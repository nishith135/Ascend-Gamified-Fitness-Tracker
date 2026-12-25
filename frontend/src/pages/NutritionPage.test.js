import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import api from '../services/api';
import NutritionPage from './NutritionPage';

const day = {
  summary: { calories: 125, water_ml: 250, water_target_ml: 3000 },
};

// jsdom exposes <dialog> but does not implement its modal methods.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function openFoodForLogging(meal = 'Breakfast') {
  fireEvent.click(await screen.findByRole('button', { name: `Add food to ${meal}` }));
  await selectOats();
}

async function selectOats() {
  fireEvent.change(screen.getByRole('textbox', { name: 'Search food' }), { target: { value: 'oats' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Select Oats' }));
}

function submitFood() {
  fireEvent.click(screen.getByRole('button', { name: 'Log Food Entry' }));
}

function setupFoodLog() {
  jest.spyOn(api, 'getDayNutrition').mockResolvedValue(day);
  jest.spyOn(api, 'getNutritionHistory').mockResolvedValue([]);
  jest.spyOn(api, 'searchFoods').mockResolvedValue({ results: [{ id: 12, name: 'Oats' }] });
  jest.spyOn(api, 'logFoodEntry').mockResolvedValue({ id: 56 });
  render(<NutritionPage />);
}

test('posts and recovers the historical day selected before opening the modal', async () => {
  setupFoodLog();
  api.logFoodEntry.mockRejectedValueOnce(new TypeError('Lost response'));
  await screen.findByText('125');
  fireEvent.click(screen.getByRole('button', { name: 'Previous Day' }));
  await openFoodForLogging();
  const [[today], [historical]] = api.getDayNutrition.mock.calls;
  expect(historical).not.toBe(today);
  submitFood();
  await screen.findByText(/Could not confirm/);
  expect(api.logFoodEntry).toHaveBeenCalledWith(expect.objectContaining({ date: historical }));
  expect(api.getDayNutrition).toHaveBeenLastCalledWith(historical);
});

test('reopening Breakfast resets the previous Lunch selection', async () => {
  setupFoodLog();
  await openFoodForLogging();
  fireEvent.click(screen.getByRole('button', { name: 'lunch' }));
  fireEvent.click(screen.getByRole('button', { name: 'Close food search' }));
  await openFoodForLogging();
  submitFood();
  await screen.findByText('Oats was added to your nutrition log.');
  expect(api.logFoodEntry).toHaveBeenCalledWith(expect.objectContaining({ meal: 'breakfast' }));
});

test('preserves Dinner through registration from an empty search', async () => {
  setupFoodLog();
  api.searchFoods.mockResolvedValueOnce({ results: [] });
  jest.spyOn(api, 'addCustomFood').mockResolvedValue({ id: 12, name: 'Oats' });
  fireEvent.click(await screen.findByRole('button', { name: 'Add food to Dinner' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Search food' }), { target: { value: 'Oats' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  fireEvent.click(await screen.findByRole('button', { name: /Register Custom Food/ }));
  fireEvent.change(screen.getByPlaceholderText('e.g. Homemade Protein Oats'), { target: { value: 'Oats' } });
  fireEvent.change(screen.getByPlaceholderText('e.g. 40'), { target: { value: '80' } });
  screen.getAllByPlaceholderText('0').forEach((input, i) => {
    fireEvent.change(input, { target: { value: ['300', '10', '40', '5'][i] } });
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save Custom Food' }));
  await screen.findByRole('dialog');
  await selectOats();
  submitFood();
  await screen.findByText('Oats was added to your nutrition log.');
  expect(api.logFoodEntry).toHaveBeenCalledWith(expect.objectContaining({ meal: 'dinner' }));
});

test('a successful reload still requires checking an uncertain entry before repeating it', async () => {
  setupFoodLog();
  api.logFoodEntry.mockRejectedValueOnce(new TypeError('Lost response'));
  await openFoodForLogging();
  submitFood();
  await screen.findByText(/Could not confirm/);
  expect(screen.getByRole('button', { name: 'Log Food Entry' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Close food search' }));
  await openFoodForLogging();
  submitFood();
  expect(api.logFoodEntry).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: /I checked.*missing/i }));
  expect(api.logFoodEntry).toHaveBeenCalledTimes(1);
  submitFood();
  await screen.findByText('Oats was added to your nutrition log.');
  expect(api.logFoodEntry).toHaveBeenCalledTimes(2);
});

test('shows a 400 validation error and allows a corrected POST without recovery', async () => {
  const getDay = jest.spyOn(api, 'getDayNutrition').mockResolvedValue(day);
  jest.spyOn(api, 'getNutritionHistory').mockResolvedValue([]);
  jest.spyOn(api, 'searchFoods').mockResolvedValue({ results: [{ id: 12, name: 'Oats' }] });
  const message = 'Ensure this value is greater than or equal to 0.1.';
  const logEntry = jest.spyOn(api, 'logFoodEntry')
    .mockRejectedValueOnce(Object.assign(new Error('Request failed'), {
      status: 400, data: { grams: [message] },
    }))
    .mockResolvedValueOnce({ id: 56 });

  render(<NutritionPage />);
  await openFoodForLogging();
  const weight = screen.getByRole('spinbutton', { name: 'Exact weight (g)' });
  fireEvent.change(weight, { target: { value: '0.05' } });
  submitFood();

  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(getDay).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Log Food Entry' })).toBeEnabled();
  fireEvent.change(weight, { target: { value: '50' } });
  submitFood();

  expect(await screen.findByText('Oats was added to your nutrition log.')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(logEntry).toHaveBeenCalledTimes(2);
  expect(logEntry).toHaveBeenLastCalledWith(expect.objectContaining({ grams: 50 }));
  expect(getDay).toHaveBeenCalledTimes(2);
});

test('reloads the saved entry after losing the POST response', async () => {
  let finishReload;
  const reload = new Promise((resolve) => { finishReload = resolve; });
  const getDay = jest.spyOn(api, 'getDayNutrition').mockResolvedValueOnce(day).mockReturnValueOnce(reload);
  jest.spyOn(api, 'getNutritionHistory').mockResolvedValue([]);
  jest.spyOn(api, 'searchFoods').mockResolvedValue({ results: [{ id: 12, name: 'Oats' }] });
  const logEntry = jest.spyOn(api, 'logFoodEntry').mockRejectedValueOnce(new TypeError('Failed to fetch'));

  render(<NutritionPage />);
  await openFoodForLogging();
  submitFood();

  expect(await screen.findByText('Checking your nutrition log for Oats…')).toBeInTheDocument();
  expect(getDay).toHaveBeenCalledTimes(2);
  expect(getDay).toHaveBeenLastCalledWith(getDay.mock.calls[0][0]);
  expect(screen.getByRole('button', { name: 'Recording...' })).toBeDisabled();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();

  await act(async () => finishReload({
    summary: { ...day.summary, calories: 225 },
    meals: { breakfast: { entries: [{ id: 56, food_name: 'Oats', grams: 100 }] } },
  }));

  expect(screen.getByRole('alert')).toHaveTextContent('Could not confirm that Oats was saved');
  expect(screen.getByRole('button', { name: 'Log Food Entry' })).toBeDisabled();
  submitFood();
  fireEvent.click(screen.getByRole('button', { name: 'Close food search' }));
  expect(screen.getByRole('button', { name: 'Edit weight for Oats' })).toBeInTheDocument();
  expect(screen.getByText('225')).toBeInTheDocument();
  expect(logEntry).toHaveBeenCalledTimes(1);
});

async function startOverlappingReloads() {
  let finishFirstReload;
  const firstReload = new Promise((resolve) => { finishFirstReload = resolve; });
  const getDay = jest.spyOn(api, 'getDayNutrition').mockResolvedValueOnce(day).mockReturnValueOnce(firstReload);
  jest.spyOn(api, 'getNutritionHistory').mockResolvedValue([]);
  jest.spyOn(api, 'searchFoods').mockResolvedValue({ results: [{ id: 12, name: 'Oats' }] });
  jest.spyOn(api, 'logFoodEntry').mockRejectedValueOnce(new TypeError('Lost POST response'));
  jest.spyOn(api, 'logWater').mockResolvedValue({});

  render(<NutritionPage />);
  await openFoodForLogging();
  submitFood();
  await screen.findByText('Checking your nutrition log for Oats…');
  fireEvent.click(screen.getByRole('button', { name: 'Close food search' }));

  // Logging water refreshes the same day while the first recovery GET is outstanding.
  let resolveLatest, rejectLatest;
  getDay.mockReturnValueOnce(new Promise((resolve, reject) => {
    resolveLatest = resolve;
    rejectLatest = reject;
  }));
  fireEvent.click(screen.getByRole('button', { name: '+250 ml' }));
  fireEvent.click(screen.getByRole('button', { name: 'Add food to Breakfast' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Search food' }), { target: { value: 'oats' } });
  const search = screen.getByRole('button', { name: 'Search' });
  expect(search).toBeDisabled();
  return { search, finishFirstReload, resolveLatest, rejectLatest };
}

test('unlocks search as soon as the latest overlapping reload succeeds', async () => {
  const { search, finishFirstReload, resolveLatest } = await startOverlappingReloads();
  await act(async () => resolveLatest({ summary: { ...day.summary, calories: 225 } }));

  expect(screen.getByText('225')).toBeInTheDocument();
  expect(search).toBeEnabled();
  expect(screen.getByRole('alert')).toHaveTextContent('Check your nutrition log for');
  fireEvent.click(search);
  expect(await screen.findByRole('button', { name: 'Select Oats' })).toBeEnabled();

  await act(async () => finishFirstReload(day));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.getByText('225')).toBeInTheDocument();
  expect(api.logFoodEntry).toHaveBeenCalledTimes(1);
});

test('keeps search locked and Retry available when the latest overlapping reload fails', async () => {
  const { search, finishFirstReload, rejectLatest } = await startOverlappingReloads();
  await act(async () => rejectLatest(new TypeError('Failed latest GET')));

  expect(search).toBeDisabled();
  expect(screen.getByText(/Reload the nutrition log for/)).toBeInTheDocument();
  const retry = screen.getByRole('button', { name: 'Retry' });
  await act(async () => finishFirstReload(day));
  expect(search).toBeDisabled();
  expect(retry).toBeEnabled();

  api.getDayNutrition.mockResolvedValueOnce(day);
  fireEvent.click(retry);
  expect(await screen.findByText(/Check your nutrition log for/)).toBeInTheDocument();
  expect(search).toBeEnabled();
  expect(api.logFoodEntry).toHaveBeenCalledTimes(1);
});

test.each([
  new TypeError('Failed to fetch'),
  Object.assign(new Error('Server error'), { status: 500 }),
])('keeps logging locked after %s and failed recovery until daily Retry succeeds', async (error) => {
  let finishRetry;
  const retry = new Promise((resolve) => { finishRetry = resolve; });
  const getDay = jest.spyOn(api, 'getDayNutrition').mockResolvedValueOnce(day)
    .mockRejectedValueOnce(new TypeError('Failed recovery GET'))
    .mockRejectedValueOnce(new TypeError('Failed retry GET'))
    .mockReturnValueOnce(retry);
  jest.spyOn(api, 'getNutritionHistory').mockResolvedValue([]);
  jest.spyOn(api, 'searchFoods').mockResolvedValue({ results: [{ id: 12, name: 'Oats' }] });
  const logEntry = jest.spyOn(api, 'logFoodEntry').mockRejectedValueOnce(error);

  render(<NutritionPage />);
  await openFoodForLogging();
  submitFood();

  const modalRetry = await screen.findByRole('button', { name: 'Retry' });
  expect(screen.getByRole('button', { name: 'Log Food Entry' })).toBeDisabled();
  fireEvent.click(modalRetry);
  expect(screen.getByRole('textbox', { name: 'Search food' })).toHaveFocus();
  expect(await screen.findByRole('button', { name: 'Retry' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Log Food Entry' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Close food search' }));
  const retryButton = screen.getByRole('button', { name: 'Retry' });
  retryButton.focus();
  userEvent.keyboard('{Enter}');
  fireEvent.click(screen.getByRole('button', { name: 'Add food to Breakfast' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Search food' }), { target: { value: 'oats' } });
  expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();
  expect(getDay.mock.calls).toEqual(Array(4).fill([getDay.mock.calls[0][0]]));

  await act(async () => finishRetry(day));
  expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
  expect(logEntry).toHaveBeenCalledTimes(1);
});

test('recovers the POST date after the user closes the modal and changes days', async () => {
  let loseResponse;
  const save = new Promise((resolve, reject) => { loseResponse = reject; });
  let finishReload;
  const reload = new Promise((resolve) => { finishReload = resolve; });
  const getDay = jest.spyOn(api, 'getDayNutrition').mockResolvedValueOnce(day)
    .mockResolvedValueOnce({ summary: { ...day.summary, calories: 305 } })
    .mockReturnValueOnce(reload);
  jest.spyOn(api, 'getNutritionHistory').mockResolvedValue([]);
  jest.spyOn(api, 'searchFoods').mockResolvedValue({ results: [{ id: 12, name: 'Oats' }] });
  const logEntry = jest.spyOn(api, 'logFoodEntry').mockReturnValueOnce(save);

  render(<NutritionPage />);
  await openFoodForLogging();
  submitFood();
  const [saveDate] = getDay.mock.calls[0];
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Previous Day' }));
  expect(await screen.findByText('305')).toBeInTheDocument();

  await act(async () => loseResponse(new TypeError('Failed to fetch')));
  expect(getDay.mock.calls[1][0]).not.toBe(saveDate);
  expect(getDay).toHaveBeenLastCalledWith(saveDate);
  expect(logEntry).toHaveBeenCalledWith(expect.objectContaining({ date: saveDate }));
  fireEvent.click(screen.getByRole('button', { name: 'Add food to Breakfast' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Search food' }), { target: { value: 'oats' } });
  expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();

  await act(async () => finishReload({ summary: { ...day.summary, calories: 405 } }));
  expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
  expect(screen.getByText(new RegExp(`Check your nutrition log for ${saveDate}`))).toBeInTheDocument();
  expect(screen.getByText('305')).toBeInTheDocument();
  expect(screen.queryByText('405')).not.toBeInTheDocument();
  expect(logEntry).toHaveBeenCalledTimes(1);
});

test('retries the selected day and moves focus to the date label', async () => {
  let finishRetry;
  const retryLoad = new Promise((resolve) => { finishRetry = resolve; });
  const getDay = jest.spyOn(api, 'getDayNutrition')
    .mockRejectedValueOnce(new Error('Network error'))
    .mockReturnValueOnce(retryLoad);
  const getHistory = jest.spyOn(api, 'getNutritionHistory').mockResolvedValue([]);

  render(<NutritionPage />);
  expect(screen.getByText('Loading daily nutrition…')).toBeInTheDocument();
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load nutrition for');
  expect(screen.queryByRole('heading', { name: 'Daily Water Intake' })).not.toBeInTheDocument();

  const retry = screen.getByRole('button', { name: 'Retry' });
  const dateLabel = screen.getByText(/^\w{3}, \w{3} \d+$/);
  retry.focus();
  userEvent.keyboard('{Enter}');
  expect(dateLabel).toHaveFocus();
  expect(screen.getByText('Loading daily nutrition…')).toBeInTheDocument();
  await act(async () => finishRetry(day));

  expect(await screen.findByRole('heading', { name: 'Caloric & Macro Intake' })).toBeInTheDocument();
  expect(screen.getByText('125')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(getDay).toHaveBeenCalledTimes(2);
  expect(getDay).toHaveBeenLastCalledWith(getDay.mock.calls[0][0]);
  expect(getHistory.mock.calls).toEqual([[7]]);
  expect(dateLabel).toHaveFocus();
});

test('keeps the daily log usable while history is pending, fails, and retries independently', async () => {
  let failHistory;
  const pendingHistory = new Promise((resolve, reject) => { failHistory = reject; });
  const getDay = jest.spyOn(api, 'getDayNutrition').mockResolvedValue(day);
  const getHistory = jest.spyOn(api, 'getNutritionHistory')
    .mockReturnValueOnce(pendingHistory)
    .mockResolvedValueOnce([{ date: '2026-12-24', calories: 325 }]);

  render(<NutritionPage />);
  const breakfastButton = await screen.findByRole('button', { name: 'Add food to Breakfast' });
  expect(breakfastButton).toBeEnabled();
  expect(screen.getByText('125')).toBeInTheDocument();
  await act(async () => failHistory(new Error('Network error')));
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the 7-day caloric trend');
  expect(breakfastButton).toBeInTheDocument();

  const retry = screen.getByRole('button', { name: 'Retry history' });
  retry.focus();
  userEvent.keyboard('{Enter}');
  expect(screen.getByRole('heading', { name: '7-Day Caloric Trend' })).toHaveFocus();
  expect(await screen.findByText('325')).toBeInTheDocument();
  expect(breakfastButton).toBeInTheDocument();
  expect(getDay).toHaveBeenCalledTimes(1);
  expect(getHistory.mock.calls).toEqual([[7], [7]]);
});

test('ignores a late response for a day the user has left', async () => {
  let finishFirstLoad;
  const firstLoad = new Promise((resolve) => { finishFirstLoad = resolve; });
  jest.spyOn(api, 'getDayNutrition')
    .mockReturnValueOnce(firstLoad)
    .mockRejectedValueOnce(new Error('Network error'));
  jest.spyOn(api, 'getNutritionHistory').mockResolvedValue([]);

  render(<NutritionPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Previous Day' }));
  expect(await screen.findByRole('alert')).toBeInTheDocument();

  await act(async () => { finishFirstLoad(day); });

  expect(screen.getByRole('alert')).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Caloric & Macro Intake' })).not.toBeInTheDocument();
});
