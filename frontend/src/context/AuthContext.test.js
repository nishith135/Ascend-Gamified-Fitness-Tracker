import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import api from '../services/api';
import { AuthProvider, useAuth } from './AuthContext';

const originalFetch = global.fetch;

function Account() {
  const { user, login, logout, refreshProfile } = useAuth();
  return (
    <>
      <p>{user?.username ?? 'Signed out'}</p>
      <button onClick={refreshProfile}>Reload</button>
      <button onClick={logout}>Logout</button>
      <button onClick={() => login('Bob', 'password')}>Switch</button>
    </>
  );
}

function ok(data) {
  return { ok: true, status: 200, json: async () => data };
}

afterEach(() => {
  jest.restoreAllMocks();
  api.clearTokens();
  global.fetch = originalFetch;
});

test.each([
  ['Logout', 'success', 'Signed out', null],
  ['Logout', 'failure', 'Signed out', null],
  ['Switch', 'success', 'Bob', 'bob-access'],
  ['Switch', 'failure', 'Bob', 'bob-access'],
])('ignores a delayed profile after %s (%s)', async (action, outcome, expected, token) => {
  api.setTokens('alice-access', 'alice-refresh');
  let finish;
  const late = new Promise((resolve) => { finish = resolve; });
  global.fetch = jest.fn()
    .mockResolvedValueOnce(ok({ username: 'Alice' }))
    .mockReturnValueOnce(late)
    .mockResolvedValueOnce(ok({ access: 'bob-access', refresh: 'bob-refresh' }))
    .mockResolvedValueOnce(ok({ username: 'Bob' }));

  render(<AuthProvider><Account /></AuthProvider>);
  await screen.findByText('Alice');
  fireEvent.click(screen.getByText('Reload'));
  fireEvent.click(screen.getByText(action));
  await screen.findByText(expected);
  const clear = jest.spyOn(api, 'clearTokens');
  await act(async () => finish(outcome === 'success'
    ? ok({ username: 'Alice' })
    : { ok: false, status: 503, json: async () => ({ detail: 'Unavailable' }) }));

  expect(screen.getByText(expected)).toBeInTheDocument();
  expect(localStorage.getItem('access_token')).toBe(token);
  expect(clear).not.toHaveBeenCalled();
});
