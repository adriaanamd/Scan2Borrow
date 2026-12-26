import { BulkBorrowCart } from '@app/core/models/bulk-borrow-cart';

describe('BulkBorrowCart', () => {
  it('adds titles up to available quantity and tracks copy barcodes', () => {
    const cart = new BulkBorrowCart();
    expect(cart.addTitle({ id: 1, title: 'Clean Code', author: 'Martin', available_quantity: 2 }, 1)).toBe(true);
    expect(cart.addTitle({ id: 1, title: 'Clean Code', author: 'Martin', available_quantity: 2 }, 5)).toBe(true);
    expect(cart.totalQuantity()).toBe(2);
    expect(cart.has(1)).toBe(true);

    expect(cart.addTitle({ id: 2, title: 'DDD', available_quantity: 1 }, 1, 'BC-101')).toBe(true);
    expect(cart.addTitle({ id: 2, title: 'DDD', available_quantity: 1 }, 1, 'BC-101')).toBe(false);
    expect(cart.addTitle({ id: 2, title: 'DDD', available_quantity: 1 }, 1, 'BC-102')).toBe(false);
    expect(cart.totalQuantity()).toBe(3);
  });

  it('rejects invalid titles or zero availability', () => {
    const cart = new BulkBorrowCart();
    expect(cart.addTitle({ id: 0, title: 'Bad', available_quantity: 5 })).toBe(false);
    expect(cart.addTitle({ id: 9, title: 'Empty', available_quantity: 0 })).toBe(false);
  });

  it('updates quantities, slices excess barcodes, removes zero lines, and clears', () => {
    const cart = new BulkBorrowCart();
    cart.addTitle({ id: 1, title: 'T', available_quantity: 3 }, 1, 'B1');
    cart.addTitle({ id: 1, title: 'T', available_quantity: 3 }, 1, 'B2');

    expect(cart.setQuantity(1, 1)).toBe(true);
    expect(cart.items()).toEqual([{ title_id: 1, quantity: 1, barcodes: ['B1'] }]);
    expect(cart.linesForDisplay()[0].title).toBe('T');

    expect(cart.setQuantity(1, 0)).toBe(true);
    expect(cart.has(1)).toBe(false);

    cart.addTitle({ id: 5, title: 'X', available_quantity: 1 }, 1);
    expect(cart.removeTitle(5)).toBe(true);
    cart.addTitle({ id: 6, title: 'Y', available_quantity: 1 }, 1);
    cart.clear();
    expect(cart.totalQuantity()).toBe(0);
  });
});
