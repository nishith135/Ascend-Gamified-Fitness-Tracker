import { useState } from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import api from '../../services/api';
import FoodSearchModal from './FoodSearchModal';

const food = {
  id: 12,
  name: 'Oats',
  portions: [{ id: 34, description: '1 bowl', gram_weight: 80 }],
};

// jsdom exposes <dialog> but does not implement its modal methods.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
});

beforeEach(() => {
  jest.spyOn(api, 'searchFoods').mockResolvedValue({ results: [food] });
  jest.spyOn(api, 'request').mockResolvedValue({ id: 56 });
});

afterEach(() => {
  jest.restoreAllMocks();
});

function searchFor(query) {
  fireEvent.change(screen.getByRole('textbox', { name: 'Search food' }), { target: { value: query } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
}

async function selectFood() {
  searchFor('oats');
  fireEvent.click(await screen.findByRole('button', { name: 'Select Oats' }));
}

test('opens a labelled dialog and restores focus after Escape', () => {
  function Harness() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>Add food</button>
        <FoodSearchModal isOpen={open} onClose={() => setOpen(false)} />
      </>
    );
  }

  render(<Harness />);
  userEvent.tab();
  const opener = screen.getByRole('button', { name: 'Add food' });
  expect(opener).toHaveFocus();
  userEvent.keyboard('{Enter}');

  const dialog = screen.getByRole('dialog', { name: 'Search Food Items' });
  expect(dialog).toHaveAttribute('role', 'dialog');
  expect(dialog).toHaveAttribute('aria-modal', 'true');
  expect(screen.getByRole('textbox', { name: 'Search food' })).toHaveFocus();

  // Browsers dispatch this native dialog event for Escape.
  fireEvent(dialog, new Event('cancel', { cancelable: true }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(opener).toHaveFocus();
});

test('supports keyboard selection and exposes labels for portion inputs', async () => {
  render(<FoodSearchModal isOpen />);
  userEvent.type(screen.getByRole('textbox', { name: 'Search food' }), 'oats{enter}');

  const result = await screen.findByRole('button', { name: 'Select Oats' });
  userEvent.tab();
  expect(screen.getByRole('button', { name: 'Search' })).toHaveFocus();
  userEvent.tab();
  expect(result).toHaveFocus();
  userEvent.keyboard('{Enter}');

  expect(screen.getByRole('heading', { name: 'Oats' })).toHaveFocus();
  expect(screen.getByRole('combobox', { name: 'Portion' })).toHaveValue('34');
  expect(screen.getByRole('spinbutton', { name: 'Quantity' })).toHaveValue(1);
  expect(screen.getByRole('spinbutton', { name: 'Exact weight (g)' })).toHaveValue(80);
});

test('entering grams deselects the portion and disables quantity', async () => {
  render(<FoodSearchModal isOpen selectedDate="2026-12-23" onClose={jest.fn()} />);
  await selectFood();
  const quantity = screen.getByRole('spinbutton', { name: 'Quantity' });
  fireEvent.change(quantity, { target: { value: '3' } });
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Exact weight (g)' }), { target: { value: '45' } });
  expect(screen.getByRole('combobox', { name: 'Portion' })).toHaveValue('');
  expect(quantity).toBeDisabled();
  expect(quantity).toHaveValue(null);
  fireEvent.click(screen.getByRole('button', { name: 'Log Food Entry' }));
  await screen.findByText('Oats was added to your nutrition log.');
  expect(JSON.parse(api.request.mock.calls[0][1].body)).toMatchObject({
    grams: 45, portion_id: null, quantity: null, amount_method: 'weighed',
  });
});

test('choosing a portion again restores quantity and posts the displayed portion', async () => {
  render(<FoodSearchModal isOpen selectedDate="2026-12-23" onClose={jest.fn()} />);
  await selectFood();
  const weight = screen.getByRole('spinbutton', { name: 'Exact weight (g)' });
  fireEvent.change(weight, { target: { value: '45' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Portion' }), { target: { value: '34' } });
  const quantity = screen.getByRole('spinbutton', { name: 'Quantity' });
  expect(quantity).toBeEnabled();
  fireEvent.change(quantity, { target: { value: '3' } });
  expect(weight).toHaveValue(240);
  fireEvent.click(screen.getByRole('button', { name: 'Log Food Entry' }));
  await screen.findByText('Oats was added to your nutrition log.');
  expect(JSON.parse(api.request.mock.calls[0][1].body)).toMatchObject({
    grams: 240, portion_id: 34, quantity: 3, amount_method: 'portion',
  });
});

async function reopenDuringSave() {
  let resolveSave, rejectSave;
  const pendingSave = new Promise((resolve, reject) => {
    resolveSave = resolve;
    rejectSave = reject;
  });
  api.request.mockReturnValueOnce(pendingSave);
  const onEntryLogged = jest.fn();

  function Harness() {
    const [open, setOpen] = useState(true);
    return (
      <>
        <button onClick={() => setOpen(true)}>Add food</button>
        <FoodSearchModal isOpen={open} selectedDate="2026-12-23" onClose={() => setOpen(false)} onEntryLogged={onEntryLogged} />
      </>
    );
  }

  render(<Harness />);
  await selectFood();
  fireEvent.click(screen.getByRole('button', { name: 'Log Food Entry' }));
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByText('Saving Oats…')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Add food' }));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'oats' } });
  expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Log Food Entry' })).not.toBeInTheDocument();
  expect(api.request).toHaveBeenCalledTimes(1);

  return { resolveSave, rejectSave, onEntryLogged };
}

test('announces a pending save without closing the reopened dialog', async () => {
  const { resolveSave, onEntryLogged } = await reopenDuringSave();
  await act(async () => resolveSave({ id: 56 }));

  expect(onEntryLogged).toHaveBeenCalledTimes(1);
  expect(onEntryLogged).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(screen.getByText('Oats was added to your nutrition log.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
});

test('requests recovery after a lost response with the dialog closed', async () => {
  const { rejectSave, onEntryLogged } = await reopenDuringSave();
  fireEvent.click(screen.getByRole('button', { name: 'Close food search' }));
  await act(async () => rejectSave(new Error('Network error')));

  expect(onEntryLogged).toHaveBeenCalledTimes(1);
  expect(onEntryLogged).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), true);
  expect(screen.getByRole('alert')).toHaveTextContent('Could not confirm that Oats was saved');
});

test('reports a late validation rejection without locking the next search', async () => {
  const { rejectSave, onEntryLogged } = await reopenDuringSave();
  fireEvent.click(screen.getByRole('button', { name: 'Close food search' }));
  const message = 'Portion does not belong to this food.';
  await act(async () => rejectSave(Object.assign(new Error(message), { status: 400 })));

  expect(screen.getByRole('alert').textContent).toBe(message);
  expect(onEntryLogged).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Add food' }));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'oats' } });
  expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
});

test('discards pending and displayed results when the search input changes', async () => {
  let finishOats;
  const oatsSearch = new Promise((resolve) => { finishOats = resolve; });
  api.searchFoods.mockReturnValueOnce(oatsSearch).mockResolvedValueOnce({ results: [] });
  render(<FoodSearchModal isOpen />);

  const input = screen.getByRole('textbox', { name: 'Search food' });
  searchFor('oats');
  searchFor('rice');
  expect(await screen.findByText('No items found matching "rice"')).toBeInTheDocument();

  await act(async () => finishOats({ results: [food] }));
  expect(screen.queryByRole('button', { name: 'Select Oats' })).not.toBeInTheDocument();
  fireEvent.change(input, { target: { value: 'beans' } });
  expect(screen.queryByText(/No items found matching/)).not.toBeInTheDocument();
});

test('describes a search result with its custom badge and nutrient details', async () => {
  api.searchFoods.mockResolvedValueOnce({ results: [{
    ...food, is_custom: true, calories_kcal: 100, protein_g: 4, carbs_g: 15, fat_g: 2,
  }] });
  render(<FoodSearchModal isOpen />);
  searchFor('oats');

  const result = await screen.findByRole('button', { name: 'Select Oats' });
  expect(result).toHaveAccessibleDescription('CUSTOM 100 kcal · P: 4g · C: 15g · F: 2g (per 100g)');
});

test.each([
  ['estimated', true, true],
  ['estimated', true, false],
  ['portion', false, true],
  ['weighed', false, false],
])('posts amount_method %s (estimated=%s, portion selected=%s)', async (method, estimated, hasPortion) => {
  const onClose = jest.fn();
  const onEntryLogged = jest.fn();
  render(<FoodSearchModal isOpen selectedDate="2026-12-23" onClose={onClose} onEntryLogged={onEntryLogged} />);
  await selectFood();

  if (!hasPortion) {
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Exact weight (g)' }), { target: { value: '100' } });
  }
  if (estimated) {
    fireEvent.click(screen.getByRole('checkbox'));
  }
  fireEvent.click(screen.getByRole('button', { name: 'Log Food Entry' }));

  expect(await screen.findByText('Oats was added to your nutrition log.')).toBeInTheDocument();
  expect(onEntryLogged).toHaveBeenCalledTimes(1);
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(api.request).toHaveBeenCalledTimes(1);
  const [[endpoint, options]] = api.request.mock.calls;
  expect(endpoint).toBe('/nutrition/entries/');
  expect(options.method).toBe('POST');
  const { date, ...payload } = JSON.parse(options.body);
  expect(date).toBe('2026-12-23');
  expect(onEntryLogged).toHaveBeenCalledWith(date);
  expect(payload).toEqual({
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
