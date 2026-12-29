import { describe, it, expect } from 'vitest';
import {
  isRecurringItem,
  recurringView,
  createItemCategorySchema,
  updateItemCategorySchema,
} from '../src';

const items = [
  { id: 'rice', name: 'Rice', category: 'Grains', share: 10, categoryRecurring: true },
  { id: 'roses', name: 'Roses', category: 'Flowers', share: 30, categoryRecurring: false },
  { id: 'cake', name: 'Cake', category: 'Cakes', share: 25, categoryRecurring: false },
  { id: 'milo', name: 'Milo', category: 'Drinks', share: 5 },
];

describe('isRecurringItem', () => {
  it('is one-off only when the category says so explicitly', () => {
    expect(isRecurringItem(items[0])).toBe(true);
    expect(isRecurringItem(items[1])).toBe(false);
    // An older API sends no flag: nothing is hidden.
    expect(isRecurringItem(items[3])).toBe(true);
    expect(isRecurringItem({ ...items[3], categoryRecurring: null })).toBe(true);
  });
});

describe('recurringView', () => {
  it('lists recurring items and counts what "show all" adds', () => {
    const view = recurringView(items, {}, false);
    expect(view.items.map((i) => i.id)).toEqual(['rice', 'milo']);
    expect(view.otherCount).toBe(2);
  });

  it('keeps a one-off item that is already in the box, in API order', () => {
    const view = recurringView(items, { cake: 1 }, false);
    expect(view.items.map((i) => i.id)).toEqual(['rice', 'cake', 'milo']);
    expect(view.otherCount).toBe(1);
  });

  it('shows everything when asked, and still reports the count', () => {
    const view = recurringView(items, {}, true);
    expect(view.items).toHaveLength(4);
    expect(view.otherCount).toBe(2);
  });

  it('has nothing to add when every category is recurring', () => {
    expect(recurringView([items[0], items[3]], {}, false).otherCount).toBe(0);
  });
});

describe('category schemas', () => {
  it('accepts the switch on create and alone on update', () => {
    expect(createItemCategorySchema.parse({ name: 'Flowers', isRecurring: false }).isRecurring).toBe(false);
    expect(updateItemCategorySchema.safeParse({ isRecurring: false }).success).toBe(true);
    expect(updateItemCategorySchema.safeParse({}).success).toBe(false);
  });
});
