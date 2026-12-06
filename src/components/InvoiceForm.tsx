import React from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown, Sparkles, Check } from 'lucide-react';
import type { InvoiceData, InvoiceSettings, LineItem } from '../types/invoice';
import {
  ADDRESSED_TO_PRESETS,
  SALUTATION_PRESETS,
  TITLE_PRESETS,
  UNIT_PRESETS,
} from '../constants/defaults';
import {
  calculateInvoiceTotals,
  calculateLineTotal,
  formatDateDDMMYYYY,
  formatNaira,
  formatVatLabel,
} from '../utils/calculations';
import { amountToNairaWords } from '../utils/amountInWords';

interface InvoiceFormProps {
  invoice: InvoiceData;
  settings: InvoiceSettings;
  onChange: (updater: (prev: InvoiceData) => InvoiceData) => void;
  onSaveDefaultVat: (newVatRate: number) => void;
}

export const InvoiceForm: React.FC<InvoiceFormProps> = ({
  invoice,
  settings,
  onChange,
  onSaveDefaultVat,
}) => {
  const totals = calculateInvoiceTotals(invoice.items, invoice.vatRate, invoice.vatEnabled);
  const amountWords = amountToNairaWords(totals.grandTotal);
  const vatDiffersFromDefault = invoice.vatRate !== settings.defaultVatRate;

  const updateRecipient = (field: keyof InvoiceData['recipient'], value: string) => {
    onChange((prev) => ({
      ...prev,
      recipient: { ...prev.recipient, [field]: value },
    }));
  };

  const updateItem = <K extends keyof LineItem>(id: string, field: K, value: LineItem[K]) => {
    onChange((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    }));
  };

  const addItem = () => {
    onChange((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          description: '',
          quantity: 1,
          unit: '',
          unitPrice: 0,
        },
      ],
    }));
  };

  const removeItem = (id: string) => {
    onChange((prev) => ({
      ...prev,
      items: prev.items.length > 1 ? prev.items.filter((item) => item.id !== id) : prev.items,
    }));
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    onChange((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.items.length) return prev;
      const next = [...prev.items];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, items: next };
    });
  };

  return (
    <div className="space-y-5 pb-10">
      {/* 1. Document Header & Date */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Document Header &amp; Date</h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
            Displays as: {formatDateDDMMYYYY(invoice.invoiceDate) || '—'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Document Title
            </label>
            <input
              type="text"
              value={invoice.documentTitle}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, documentTitle: e.target.value }))
              }
              placeholder="PROFORMA INVOICE"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium uppercase focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
            />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {TITLE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChange((prev) => ({ ...prev, documentTitle: preset }))}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                    invoice.documentTitle.trim().toUpperCase() === preset
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Invoice Date
            </label>
            <input
              type="date"
              value={invoice.invoiceDate}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, invoiceDate: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 2. Client / Recipient Details */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h2 className="mb-3.5 text-sm font-semibold text-slate-900">
          Client / Recipient Details
        </h2>

        <div className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Addressed To (Recipient Title)
            </label>
            <input
              type="text"
              value={invoice.recipient.addressedTo}
              onChange={(e) => updateRecipient('addressedTo', e.target.value)}
              placeholder="The Managing Director,"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
            />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {ADDRESSED_TO_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateRecipient('addressedTo', preset)}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                    invoice.recipient.addressedTo === preset
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {preset.replace(/,$/, '')}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Client Company / Organization Name
              </label>
              <input
                type="text"
                value={invoice.recipient.companyName}
                onChange={(e) => updateRecipient('companyName', e.target.value)}
                placeholder="e.g. An Nur Farm Ltd,"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Salutation
              </label>
              <input
                type="text"
                list="salutation-presets"
                value={invoice.recipient.salutation}
                onChange={(e) => updateRecipient('salutation', e.target.value)}
                placeholder="Dear Sir,"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
              <datalist id="salutation-presets">
                {SALUTATION_PRESETS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Client Address (multi-line)
            </label>
            <textarea
              rows={2}
              value={invoice.recipient.addressLines}
              onChange={(e) => updateRecipient('addressLines', e.target.value)}
              placeholder={'Ilemona, Via Offa,\nKwara State.'}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 3. Products / Line Items */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-3.5 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Products / Line Items</h2>
            <p className="text-xs text-slate-500">
              S/N and line totals calculate automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-emerald-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Product
          </button>
        </div>

        <datalist id="unit-presets">
          {UNIT_PRESETS.filter(Boolean).map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>

        <div className="space-y-3">
          {invoice.items.map((item, idx) => {
            const lineTotal = calculateLineTotal(item.quantity, item.unitPrice);
            return (
              <div
                key={item.id}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-slate-300"
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-emerald-100 px-2 text-xs font-bold text-emerald-800">
                    #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="mr-2 text-xs font-semibold text-slate-700">
                      Total: <span className="text-emerald-800">{formatNaira(lineTotal)}</span>
                    </span>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === invoice.items.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={invoice.items.length === 1}
                      onClick={() => removeItem(item.id)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600 disabled:opacity-30"
                      title="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Product Description
                    </label>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                      placeholder="e.g. 80 Litres Kenosept L"
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Qty
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={item.quantity === 0 ? '' : item.quantity}
                      onChange={(e) =>
                        updateItem(item.id, 'quantity', parseFloat(e.target.value) || 0)
                      }
                      placeholder="80"
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Unit (opt.)
                    </label>
                    <input
                      type="text"
                      list="unit-presets"
                      value={item.unit}
                      onChange={(e) => updateItem(item.id, 'unit', e.target.value)}
                      placeholder="L, pcs..."
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Unit Price (₦)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={item.unitPrice === 0 ? '' : item.unitPrice}
                      onChange={(e) =>
                        updateItem(item.id, 'unitPrice', parseFloat(e.target.value) || 0)
                      }
                      placeholder="26000"
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. VAT, Subtotal & Summary */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h2 className="mb-3.5 text-sm font-semibold text-slate-900">
          Tax, Summary &amp; Amount in Words
        </h2>

        <div className="mb-4 flex flex-wrap items-center gap-4">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={invoice.showSubtotal}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, showSubtotal: e.target.checked }))
              }
              className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
            />
            Show Subtotal Row
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={invoice.vatEnabled}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, vatEnabled: e.target.checked }))
              }
              className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
            />
            Include VAT
          </label>

          {invoice.vatEnabled && (
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-600">VAT %</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={invoice.vatRate}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    vatRate: parseFloat(e.target.value) || 0,
                  }))
                }
                className="w-20 rounded-md border border-slate-300 px-2.5 py-1 text-sm font-medium focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
              {vatDiffersFromDefault && (
                <button
                  type="button"
                  onClick={() => onSaveDefaultVat(invoice.vatRate)}
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
                >
                  <Check className="h-3 w-3" />
                  Set {invoice.vatRate}% as default
                </button>
              )}
            </div>
          )}
        </div>

        {/* Live Totals Card */}
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-700">
              <span>Subtotal</span>
              <span className="font-mono font-medium">{formatNaira(totals.subtotal)}</span>
            </div>
            {invoice.vatEnabled && (
              <div className="flex justify-between text-slate-700">
                <span>{formatVatLabel(invoice.vatRate)}</span>
                <span className="font-mono font-medium">{formatNaira(totals.vatAmount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-emerald-200 pt-2 text-base font-bold text-slate-900">
              <span>Grand Total</span>
              <span className="font-mono text-emerald-900">{formatNaira(totals.grandTotal)}</span>
            </div>
          </div>

          <div className="mt-3 border-t border-emerald-200/80 pt-2.5">
            <div className="mb-1 flex items-center gap-1 text-[11px] font-semibold tracking-wide text-emerald-800 uppercase">
              <Sparkles className="h-3 w-3" />
              Auto-Generated Amount in Words
            </div>
            <p className="text-xs font-semibold text-slate-800">{amountWords}</p>
          </div>
        </div>
      </section>
    </div>
  );
};
