import api from './api';

const originalFetch = global.fetch;
const originalLocks = Object.getOwnPropertyDescriptor(navigator, 'locks');
const unauthorized = { detail: 'Access token expired' };

function response(status, data) {
  return { status, ok: status >= 200 && status < 300, json: async () => data };
}

beforeEach(() => {
  api.setTokens('old-access', 'old-refresh');
  global.fetch = jest.fn();
});

afterEach(() => {
  if (originalLocks) Object.defineProperty(navigator, 'locks', originalLocks);
  else delete navigator.locks;
  jest.restoreAllMocks();
  api.clearTokens();
  global.fetch = originalFetch;
});

function anotherTab() {
  let tab;
  jest.isolateModules(() => { tab = require('./api').default; });
  return tab;
}

test.each([true, false])('two tabs take turns refreshing shared credentials (Web Locks available: %s)', async (withLocks) => {
  const queues = new Map();
  const locks = {
    request(name, work) {
      const next = (queues.get(name) || Promise.resolve()).then(work);
      queues.set(name, next);
      return next;
    },
  };
  Object.defineProperty(navigator, 'locks', { configurable: true, value: withLocks ? locks : undefined });
  const peer = anotherTab();
  let rotations = 0;
  fetch.mockImplementation(async (url, options) => {
    if (url.endsWith('/auth/token/refresh/')) {
      rotations += 1;
      return rotations === 1
        ? response(200, { access: 'rotated', refresh: 'next' })
        : response(401, unauthorized);
    }
    return options.headers.Authorization === 'Bearer rotated'
      ? response(200, { id: 1 })
      : response(401, unauthorized);
  });

  await expect(Promise.all([api.getProfile(), peer.getProfile()])).resolves.toEqual([{ id: 1 }, { id: 1 }]);
  expect(rotations).toBe(1);
  expect(localStorage.getItem('refresh_token')).toBe('next');
  expect(peer.accessToken).toBe('rotated');
});

test.each([200, 401])('a late refresh (%s) cannot replace or clear another tab’s login', async (status) => {
  const peer = anotherTab();
  let start, finish;
  const started = new Promise((resolve) => { start = resolve; });
  const pending = new Promise((resolve) => { finish = resolve; });
  fetch.mockResolvedValueOnce(response(401, unauthorized))
    .mockImplementationOnce(() => {
      start();
      return pending;
    });
  const request = api.getProfile();
  await started;
  peer.setTokens('other-access', 'other-refresh');
  finish(response(status, { access: 'stale', refresh: 'stale-refresh' }));

  await expect(request).rejects.toMatchObject({ status: 401 });
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(localStorage.getItem('access_token')).toBe('other-access');
  expect(localStorage.getItem('refresh_token')).toBe('other-refresh');
  api.logout();
  expect(localStorage.getItem('refresh_token')).toBe('other-refresh');
  peer.logout();
});

test('an explicit sign out still ends the same session after a peer rotation', async () => {
  const peer = anotherTab();
  fetch.mockResolvedValueOnce(response(401, unauthorized))
    .mockResolvedValueOnce(response(200, { access: 'rotated', refresh: 'next' }))
    .mockResolvedValueOnce(response(200, { id: 1 }));
  await peer.getProfile();
  api.logout();
  expect(localStorage.getItem('access_token')).toBeNull();
  expect(localStorage.getItem('refresh_token')).toBeNull();
});

test('explicit sign out revokes the refresh token without blocking local cleanup', () => {
  api.logout();

  expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/auth\/logout\/$/), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer old-access',
    },
    body: JSON.stringify({ refresh: 'old-refresh' }),
  });
  expect(localStorage.getItem('access_token')).toBeNull();
  expect(localStorage.getItem('refresh_token')).toBeNull();
});

test('a late 401 never retries a write as a different account', async () => {
  const peer = anotherTab();
  let finish;
  fetch.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
  const write = api.logFoodEntry({ food_id: 12, grams: 50, meal: 'lunch', date: '2026-12-23' });
  peer.setTokens('other-access', 'other-refresh');
  finish(response(401, unauthorized));
  await expect(write).rejects.toMatchObject({ status: 401 });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem('refresh_token')).toBe('other-refresh');
  peer.logout();
});

test('shares one refresh POST and retries both requests with the rotated access token', async () => {
  fetch
    .mockResolvedValueOnce(response(401, unauthorized))
    .mockResolvedValueOnce(response(401, unauthorized))
    .mockResolvedValueOnce(response(200, { access: 'new-access', refresh: 'new-refresh' }))
    .mockResolvedValueOnce(response(200, { id: 1 }))
    .mockResolvedValueOnce(response(200, { id: 2 }));

  await expect(Promise.all([api.getProfile(), api.getTodayNutrition()]))
    .resolves.toEqual([{ id: 1 }, { id: 2 }]);

  expect(fetch).toHaveBeenCalledTimes(5);
  expect(fetch).toHaveBeenNthCalledWith(3, expect.stringMatching(/\/auth\/token\/refresh\/$/), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: 'old-refresh' }),
  });
  const [profile, nutrition, , profileRetry, nutritionRetry] = fetch.mock.calls;
  expect(profile[1].headers.Authorization).toBe('Bearer old-access');
  expect(nutrition[1].headers.Authorization).toBe('Bearer old-access');
  expect(profileRetry[0]).toBe(profile[0]);
  expect(nutritionRetry[0]).toBe(nutrition[0]);
  expect(profileRetry[1].headers.Authorization).toBe('Bearer new-access');
  expect(nutritionRetry[1].headers.Authorization).toBe('Bearer new-access');
  expect(localStorage.getItem('access_token')).toBe('new-access');
  expect(localStorage.getItem('refresh_token')).toBe('new-refresh');
});

test.each([
  ['a new access token', { access: 'new-access' }, 'old-refresh'],
  ['the same access token', { access: 'old-access', refresh: 'new-refresh' }, 'new-refresh'],
])('retries a late 401 after refresh returns %s', async (_description, tokens, refreshToken) => {
  let completeNutritionRequest;
  const delayedResponse = new Promise((resolve) => { completeNutritionRequest = resolve; });
  fetch
    .mockResolvedValueOnce(response(401, unauthorized))
    .mockReturnValueOnce(delayedResponse)
    .mockResolvedValueOnce(response(200, tokens))
    .mockResolvedValueOnce(response(200, { id: 1 }))
    .mockResolvedValueOnce(response(200, { id: 2 }));

  const profileRequest = api.getProfile();
  const nutritionRequest = api.getTodayNutrition();
  await expect(profileRequest).resolves.toEqual({ id: 1 });
  completeNutritionRequest(response(401, unauthorized));
  await expect(nutritionRequest).resolves.toEqual({ id: 2 });

  expect(fetch).toHaveBeenCalledTimes(5);
  expect(fetch.mock.calls.filter(([url]) => url.endsWith('/auth/token/refresh/'))).toHaveLength(1);
  expect(fetch.mock.calls[4][0]).toBe(fetch.mock.calls[1][0]);
  expect(fetch.mock.calls[4][1].headers.Authorization).toBe(`Bearer ${tokens.access}`);
  expect(localStorage.getItem('refresh_token')).toBe(refreshToken);
});

test('clears tokens once and rejects both requests when the shared refresh fails', async () => {
  const clearTokens = jest.spyOn(api, 'clearTokens');
  fetch
    .mockResolvedValueOnce(response(401, unauthorized))
    .mockResolvedValueOnce(response(401, unauthorized))
    .mockResolvedValueOnce(response(401, { detail: 'Refresh token expired' }));

  const results = await Promise.allSettled([api.getProfile(), api.getTodayNutrition()]);

  expect(results).toEqual(Array(2).fill({
    status: 'rejected',
    reason: expect.objectContaining({ status: 401, message: unauthorized.detail, data: unauthorized }),
  }));
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(clearTokens).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem('access_token')).toBeNull();
  expect(localStorage.getItem('refresh_token')).toBeNull();
});

test('discards an in-flight refresh result after the session changes', async () => {
  let completeRefresh;
  const pendingRefresh = new Promise((resolve) => { completeRefresh = resolve; });
  let startRefresh;
  const refreshStarted = new Promise((resolve) => { startRefresh = resolve; });
  fetch
    .mockResolvedValueOnce(response(401, unauthorized))
    .mockImplementationOnce(() => {
      startRefresh();
      return pendingRefresh;
    });

  const request = api.getProfile();
  await refreshStarted;
  api.setTokens('signed-in-access', 'signed-in-refresh');
  completeRefresh(response(200, { access: 'stale-access', refresh: 'stale-refresh' }));

  await expect(request).rejects.toMatchObject({ status: 401 });
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(localStorage.getItem('access_token')).toBe('signed-in-access');
  expect(localStorage.getItem('refresh_token')).toBe('signed-in-refresh');
});

test('renews the fallback refresh lease while a refresh is still running', async () => {
  jest.useFakeTimers();
  Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined });
  let completeRefresh;
  let signalRefreshStarted;
  const refreshStarted = new Promise((resolve) => { signalRefreshStarted = resolve; });
  fetch
    .mockResolvedValueOnce(response(401, unauthorized))
    .mockImplementationOnce(() => {
      signalRefreshStarted();
      return new Promise((resolve) => { completeRefresh = resolve; });
    });

  const request = api.getProfile();
  await refreshStarted;
  jest.advanceTimersByTime(16000);

  const lease = localStorage.getItem('ascend.refresh');
  expect(Number(lease.split(':')[0])).toBeGreaterThan(Date.now());

  completeRefresh(response(200, { access: 'renewed-access', refresh: 'renewed-refresh' }));
  fetch.mockResolvedValueOnce(response(200, { id: 1 }));
  await expect(request).resolves.toEqual({ id: 1 });
  expect(localStorage.getItem('ascend.refresh')).toBeNull();
  jest.useRealTimers();
});

test('retries once more when an adopted peer access token is already expired', async () => {
  const locks = {
    request(_name, work) {
      localStorage.setItem('access_token', 'peer-access');
      localStorage.setItem('refresh_token', 'peer-refresh');
      return work();
    },
  };
  Object.defineProperty(navigator, 'locks', { configurable: true, value: locks });
  fetch
    .mockResolvedValueOnce(response(401, unauthorized))
    .mockResolvedValueOnce(response(401, unauthorized))
    .mockResolvedValueOnce(response(200, { access: 'new-access', refresh: 'new-refresh' }))
    .mockResolvedValueOnce(response(200, { id: 1 }));

  await expect(api.getProfile()).resolves.toEqual({ id: 1 });
  expect(fetch).toHaveBeenCalledTimes(4);
  expect(fetch.mock.calls[2][0]).toMatch(/\/auth\/token\/refresh\/$/);
  expect(fetch.mock.calls[3][1].headers.Authorization).toBe('Bearer new-access');
  expect(localStorage.getItem('access_token')).toBe('new-access');
  expect(localStorage.getItem('refresh_token')).toBe('new-refresh');
});

test('keeps concurrent requests recoverable after adopting an expired peer token', async () => {
  let adoption = true;
  const locks = {
    request(_name, work) {
      if (adoption) {
        adoption = false;
        localStorage.setItem('access_token', 'peer-access');
        localStorage.setItem('refresh_token', 'peer-refresh');
      }
      return work();
    },
  };
  Object.defineProperty(navigator, 'locks', { configurable: true, value: locks });
  let regularRequests = 0;
  fetch.mockImplementation(async (url, options) => {
    if (url.endsWith('/auth/token/refresh/')) {
      return response(200, { access: 'new-access', refresh: 'new-refresh' });
    }
    regularRequests += 1;
    if (regularRequests <= 4) return response(401, unauthorized);
    return response(200, { id: regularRequests });
  });

  await expect(Promise.all([api.getProfile(), api.getTodayNutrition()]))
    .resolves.toEqual(expect.arrayContaining([{ id: 5 }, { id: 6 }]));
  expect(fetch.mock.calls.filter(([url]) => url.endsWith('/auth/token/refresh/'))).toHaveLength(1);
});

test('reuses a newer token generation after a delayed original 401', async () => {
  const locks = { request: (_name, work) => work() };
  Object.defineProperty(navigator, 'locks', { configurable: true, value: locks });
  let releaseOriginal;
  const originalResponse = new Promise((resolve) => { releaseOriginal = resolve; });
  fetch
    .mockImplementationOnce(() => originalResponse)
    .mockResolvedValueOnce(response(401, unauthorized))
    .mockResolvedValueOnce(response(200, { id: 1 }))
    .mockResolvedValueOnce(response(200, { id: 2 }));

  const originalRequest = api.getTodayNutrition();
  localStorage.setItem('access_token', 'peer-access');
  localStorage.setItem('refresh_token', 'peer-refresh');
  await expect(api.getProfile()).resolves.toEqual({ id: 1 });
  releaseOriginal(response(401, unauthorized));

  await expect(originalRequest).resolves.toEqual({ id: 2 });
  expect(fetch.mock.calls[3][1].headers.Authorization).toBe('Bearer peer-access');
});

test('times out a stalled fallback refresh and releases its lease', async () => {
  jest.useFakeTimers();
  Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined });
  let signalRefreshStarted;
  const refreshStarted = new Promise((resolve) => { signalRefreshStarted = resolve; });
  fetch
    .mockResolvedValueOnce(response(401, unauthorized))
    .mockImplementationOnce(() => {
      signalRefreshStarted();
      return new Promise(() => {});
    });

  const request = api.getProfile();
  await refreshStarted;
  jest.advanceTimersByTime(30000);

  await expect(request).rejects.toMatchObject({ status: 401 });
  expect(localStorage.getItem('ascend.refresh')).toBeNull();
  expect(localStorage.getItem('refresh_token')).toBe('old-refresh');
  jest.useRealTimers();
});

test.each([401, 403])('returns a final %s with the original error shape', async (status) => {
  const detail = { detail: 'Request denied' };
  if (status === 401) {
    fetch
      .mockResolvedValueOnce(response(401, unauthorized))
      .mockResolvedValueOnce(response(200, { access: 'new-access' }));
  }
  fetch.mockResolvedValueOnce(response(status, detail));

  await expect(api.getProfile()).rejects.toMatchObject({ status, message: detail.detail, data: detail });
  expect(fetch).toHaveBeenCalledTimes(status === 401 ? 3 : 1);
});
