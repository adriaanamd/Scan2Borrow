export interface CartBookInput {
  id?: number | string;
  title_id?: number | string;
  title?: string;
  author?: string;
  available_quantity?: number | string;
  quantity?: number | string;
}

export interface CartLine {
  title_id: number;
  title: string;
  author: string;
  available_quantity: number;
  quantity: number;
  barcodes: string[];
}

export interface CartItemPayload {
  title_id: number;
  quantity: number;
  barcodes: string[];
}

export class BulkBorrowCart {
  private readonly lines = new Map<number, CartLine>();

  addTitle(book: CartBookInput | null | undefined, quantity = 1, barcode = ''): boolean {
    const titleId = Number(book?.id ?? book?.title_id ?? 0);
    if (!titleId) return false;
    const available = Math.max(0, Number(book?.available_quantity ?? book?.quantity ?? 0));
    const line: CartLine = this.lines.get(titleId) || {
      title_id: titleId,
      title: book?.title || '',
      author: book?.author || '',
      available_quantity: available,
      quantity: 0,
      barcodes: [],
    };
    line.available_quantity = available || line.available_quantity;
    const copyBarcode = String(barcode || '').trim();
    if (copyBarcode) {
      if (line.barcodes.includes(copyBarcode)) return false;
      if (line.quantity >= line.available_quantity) return false;
      line.barcodes.push(copyBarcode);
      line.quantity += 1;
    } else {
      line.quantity = Math.min(
        line.available_quantity,
        line.quantity + Math.max(0, Number(quantity) || 0),
      );
    }
    if (line.quantity === 0) return false;
    this.lines.set(titleId, line);
    return true;
  }

  setQuantity(titleId: number | string, quantity: number | string): boolean {
    const key = Number(titleId);
    const line = this.lines.get(key);
    if (!line) return false;
    const next = Math.max(0, Math.min(line.available_quantity, Number(quantity) || 0));
    line.quantity = next;
    line.barcodes = line.barcodes.slice(0, next);
    if (next === 0) this.lines.delete(key);
    return true;
  }

  removeTitle(titleId: number | string): boolean {
    return this.lines.delete(Number(titleId));
  }

  clear(): void {
    this.lines.clear();
  }

  has(titleId: number | string): boolean {
    return this.lines.has(Number(titleId));
  }

  totalQuantity(): number {
    return Array.from(this.lines.values()).reduce((total, line) => total + line.quantity, 0);
  }

  items(): CartItemPayload[] {
    return Array.from(this.lines.values()).map(({ title_id, quantity, barcodes }) => ({
      title_id,
      quantity,
      barcodes: [...barcodes],
    }));
  }

  linesForDisplay(): CartLine[] {
    return Array.from(this.lines.values()).map((line) => ({
      ...line,
      barcodes: [...line.barcodes],
    }));
  }
}
