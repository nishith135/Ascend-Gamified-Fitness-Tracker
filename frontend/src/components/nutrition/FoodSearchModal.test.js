import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import api from '../../services/api';
import FoodSearchModal from './FoodSearchModal';

const food = {
  id: 12,
  name: 'Oats',
  portions: [{ id: 34, description: '1 bowl', gram_weight: 80 }],
};

beforeEach(() => {
  jest.spyOn(api, 'searchFoods').mockResolvedValue({ results: [food] });
  jest.spyOn(api, 'request').mockResolvedValue({ id: 56 });
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function selectFood() {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'oats' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  fireEvent.click(await screen.findByText(food.name));
}

test.each([
  ['estimated', true, true],
  ['estimated', true, false],
  ['portion', false, true],
  ['weighed', false, false],
])('posts amount_method %s (estimated=%s, portion selected=%s)', async (method, estimated, hasPortion) => {
  const onClose = jest.fn();
  const onEntryLogged = jest.fn();
  render(<FoodSearchModal isOpen onClose={onClose} onEntryLogged={onEntryLogged} />);
  await selectFood();

  if (!hasPortion) {
    fireEvent.change(screen.getByPlaceholderText('Grams'), { target: { value: '100' } });
  }
  if (estimated) {
    fireEvent.click(screen.getByRole('checkbox'));
  }
  fireEvent.click(screen.getByRole('button', { name: 'Log Food Entry' }));

  await waitFor(() => expect(onEntryLogged).toHaveBeenCalledTimes(1));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(api.request).toHaveBeenCalledTimes(1);
  const [[endpoint, options]] = api.request.mock.calls;
  expect(endpoint).toBe('/nutrition/entries/');
  expect(options.method).toBe('POST');
  expect(JSON.parse(options.body)).toEqual({
    food_id: food.id,
    meal: 'breakfast',
    grams: hasPortion ? 80 : 100,
    portion_id: hasPortion ? 34 : null,
    quantity: hasPortion ? 1 : null,
    amount_method: method,
  });
});

test('starts each food selection with estimation disabled', async () => {
  render(<FoodSearchModal isOpen />);
  await selectFood();
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  fireEvent.click(screen.getByText(food.name));

  expect(screen.getByRole('checkbox').checked).toBe(false);
});

test('reopens the modal with estimation disabled', async () => {
  const { rerender } = render(<FoodSearchModal isOpen />);
  await selectFood();
  fireEvent.click(screen.getByRole('checkbox'));

  rerender(<FoodSearchModal isOpen={false} />);
  rerender(<FoodSearchModal isOpen />);
  await selectFood();

  expect(screen.getByRole('checkbox').checked).toBe(false);
});
