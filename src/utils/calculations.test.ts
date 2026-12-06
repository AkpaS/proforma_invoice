import { describe, expect, it } from 'vitest';
import {
  buildPdfFilename,
  calculateInvoiceTotals,
  calculateLineTotal,
  formatDateDDMMYYYY,
  formatNaira,
  formatQuantityDisplay,
  formatVatLabel,
} from './calculations';
import type { LineItem } from '../types/invoice';

describe('calculations', () => {
  it('computes the exact official sample invoice totals', () => {
    const items: LineItem[] = [
      {
        id: '1',
        description: '80 Litres Kenosept L',
        quantity: 80,
        unit: 'L',
        unitPrice: 26000,
      },
    ];
    expect(calculateLineTotal(80, 26000)).toBe(2080000);
    const totals = calculateInvoiceTotals(items, 7.5, true);
    expect(totals).toEqual({
      subtotal: 2080000,
      vatAmount: 156000,
      grandTotal: 2236000,
    });
  });

  it('handles multiple items and VAT disabled', () => {
    const items: LineItem[] = [
      { id: '1', description: 'Item A', quantity: 3, unit: 'pcs', unitPrice: 1250.5 },
      { id: '2', description: 'Item B', quantity: 2, unit: 'bags', unitPrice: 5000 },
    ];
    expect(calculateInvoiceTotals(items, 7.5, false)).toEqual({
      subtotal: 13751.5,
      vatAmount: 0,
      grandTotal: 13751.5,
    });
  });

  it('formats currency, quantities, VAT labels, dates, and filenames', () => {
    expect(formatNaira(2236000)).toBe('₦2,236,000.00');
    expect(formatQuantityDisplay(80, 'L')).toBe('80L');
    expect(formatQuantityDisplay(12, 'bags')).toBe('12 bags');
    expect(formatQuantityDisplay(5, '')).toBe('5');
    expect(formatVatLabel(7.5)).toBe('7.5% VAT');
    expect(formatVatLabel(5)).toBe('5% VAT');
    expect(formatDateDDMMYYYY('2026-11-30')).toBe('30/11/2026');
    expect(buildPdfFilename('PROFORMA INVOICE', 'An Nur Farm Ltd,', '2026-11-30')).toBe(
      'PROFORMA_INVOICE_An_Nur_Farm_Ltd_2026-11-30.pdf',
    );
  });
});
