import type { InvoiceTotals, LineItem } from '../types/invoice';

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateLineTotal(quantity: number, unitPrice: number): number {
  const safeQty = Number.isFinite(quantity) && quantity > 0 ? quantity : 0;
  const safePrice = Number.isFinite(unitPrice) && unitPrice > 0 ? unitPrice : 0;
  return roundCurrency(safeQty * safePrice);
}

export function calculateInvoiceTotals(
  items: LineItem[],
  vatRate: number,
  vatEnabled: boolean,
): InvoiceTotals {
  const subtotal = roundCurrency(
    items.reduce((sum, item) => sum + calculateLineTotal(item.quantity, item.unitPrice), 0),
  );
  const safeRate = vatEnabled && Number.isFinite(vatRate) && vatRate > 0 ? vatRate : 0;
  const vatAmount = roundCurrency((subtotal * safeRate) / 100);
  const grandTotal = roundCurrency(subtotal + vatAmount);

  return { subtotal, vatAmount, grandTotal };
}

export function formatNumber(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return safe.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatNaira(amount: number): string {
  return `₦${formatNumber(amount)}`;
}

export function formatQuantityDisplay(quantity: number, unit: string): string {
  if (!Number.isFinite(quantity)) return '0';
  const qtyStr = Number.isInteger(quantity)
    ? String(quantity)
    : String(roundCurrency(quantity));
  const cleanUnit = unit.trim();
  if (!cleanUnit) return qtyStr;
  // Match sample "80L" for single-letter units like L, otherwise "80 pcs"
  return cleanUnit.length === 1 ? `${qtyStr}${cleanUnit}` : `${qtyStr} ${cleanUnit}`;
}

export function formatDateDDMMYYYY(isoDate: string): string {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatVatLabel(vatRate: number): string {
  const safe = Number.isFinite(vatRate) && vatRate >= 0 ? vatRate : 0;
  const formatted = Number.isInteger(safe) ? String(safe) : String(roundCurrency(safe));
  return `${formatted}% VAT`;
}

export function buildPdfFilename(documentTitle: string, companyName: string, isoDate: string): string {
  const cleanTitle = (documentTitle || 'Proforma_Invoice')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const cleanClient = (companyName || 'Client')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const cleanDate = isoDate || 'draft';
  return `${cleanTitle}_${cleanClient}_${cleanDate}.pdf`;
}
