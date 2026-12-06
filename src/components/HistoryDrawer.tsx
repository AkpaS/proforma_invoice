import React from 'react';
import { X, FileText, Copy, Trash2, Clock } from 'lucide-react';
import type { SavedInvoiceRecord } from '../types/invoice';
import { formatDateDDMMYYYY, formatNaira } from '../utils/calculations';

interface HistoryDrawerProps {
  isOpen: boolean;
  records: SavedInvoiceRecord[];
  onClose: () => void;
  onLoad: (record: SavedInvoiceRecord) => void;
  onDuplicate: (record: SavedInvoiceRecord) => void;
  onDelete: (id: string) => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  records,
  onClose,
  onLoad,
  onDuplicate,
  onDelete,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-emerald-700" />
            <h2 className="text-base font-semibold text-slate-900">
              Saved Invoices ({records.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close history"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {records.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
              <FileText className="mb-3 h-8 w-8 text-slate-400" />
              <p className="text-sm font-medium text-slate-700">No saved invoices yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Click &ldquo;Save&rdquo; or download a PDF to keep a local copy here for quick reuse.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs transition hover:border-emerald-300"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-800 uppercase">
                        {rec.invoice.documentTitle || 'PROFORMA INVOICE'}
                      </span>
                      <h3 className="mt-1 truncate text-sm font-semibold text-slate-900">
                        {rec.invoice.recipient.companyName || 'Untitled Client'}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Date: {formatDateDDMMYYYY(rec.invoice.invoiceDate)} &middot;{' '}
                        {rec.invoice.items.length} item{rec.invoice.items.length === 1 ? '' : 's'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900">
                        {formatNaira(rec.grandTotal)}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {new Date(rec.savedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onLoad(rec);
                        onClose();
                      }}
                      className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDuplicate(rec);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Copy className="h-3 w-3" />
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(rec.id)}
                      className="inline-flex items-center rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Delete saved invoice"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
