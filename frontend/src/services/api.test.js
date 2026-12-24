import api from './api';

const originalFetch = global.fetch;
const unauthorized = { detail: 'Access token expired' };

function response(status, data) {
  return { status, ok: status >= 200 && status < 300, json: async () => data };
}

beforeEach(() => {
  api.setTokens('old-access', 'old-refresh');
  global.fetch = jest.fn();
});

afterEach(() => {
  jest.restoreAllMocks();
  api.clearTokens();
  global.fetch = originalFetch;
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
