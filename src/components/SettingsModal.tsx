import React, { useRef, useState } from 'react';
import { X, Upload, PenTool, RotateCcw, Trash2, Building2, Percent, UserCheck } from 'lucide-react';
import type { BankAccount, InvoiceSettings } from '../types/invoice';
import { DEFAULT_SETTINGS, DEFAULT_SIGNATURE_PATH, withBaseUrl } from '../constants/defaults';
import { SignaturePad } from './SignaturePad';

interface SettingsModalProps {
  isOpen: boolean;
  settings: InvoiceSettings;
  onClose: () => void;
  onSave: (next: InvoiceSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<InvoiceSettings>(settings);
  const [showDrawPad, setShowDrawPad] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const updateBank = (index: 0 | 1, field: keyof BankAccount, value: string) => {
    setDraft((prev) => {
      const nextBanks: [BankAccount, BankAccount] = [
        { ...prev.bankAccounts[0] },
        { ...prev.bankAccounts[1] },
      ];
      nextBanks[index][field] = value;
      return { ...prev, bankAccounts: nextBanks };
    });
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({
          ...prev,
          signatory: { ...prev.signatory, signatureDataUrl: reader.result as string },
        }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleResetAll = () => {
    setDraft(structuredClone(DEFAULT_SETTINGS));
    setShowDrawPad(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Invoice Defaults &amp; Company Settings
            </h2>
            <p className="text-xs text-slate-500">
              Saved locally in your browser so you don&apos;t have to re-enter standard VAT, signatory, or bank details.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSave} className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Standard VAT & Display */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <Percent className="h-4 w-4 text-emerald-700" />
              Standard Tax &amp; Table Defaults
            </div>
            <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Default VAT Rate (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={draft.defaultVatRate}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      defaultVatRate: parseFloat(e.target.value) || 0,
                    }))
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Standard Nigerian VAT is 7.5%.
                </p>
              </div>
              <div className="flex items-center pt-4">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={draft.defaultShowSubtotal}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        defaultShowSubtotal: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
                  />
                  Show SUBTOTAL row by default
                </label>
              </div>
            </div>
          </section>

          {/* Authorizing Signatory */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <UserCheck className="h-4 w-4 text-emerald-700" />
              Authorizing Signatory
            </div>
            <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Signatory Name
                  </label>
                  <input
                    type="text"
                    value={draft.signatory.name}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        signatory: { ...prev.signatory, name: e.target.value },
                      }))
                    }
                    placeholder="Isaac OTENG"
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Signatory Role / Title
                  </label>
                  <input
                    type="text"
                    value={draft.signatory.title}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        signatory: { ...prev.signatory, title: e.target.value },
                      }))
                    }
                    placeholder="Product Services Manager"
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Signature Image
                </label>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex h-16 w-36 items-center justify-center rounded-md border border-slate-300 bg-white p-2">
                    {draft.signatory.signatureDataUrl ? (
                      <img
                        src={withBaseUrl(draft.signatory.signatureDataUrl)}
                        alt="Authorizing signature"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-xs text-slate-400">No signature</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={handleSignatureUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Upload PNG/JPG
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDrawPad((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <PenTool className="h-3.5 w-3.5" />
                      Draw Signature
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((prev) => ({
                          ...prev,
                          signatory: {
                            ...prev.signatory,
                            signatureDataUrl: DEFAULT_SIGNATURE_PATH,
                          },
                        }));
                        setShowDrawPad(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Default (Isaac OTENG)
                    </button>
                    {draft.signatory.signatureDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            signatory: { ...prev.signatory, signatureDataUrl: null },
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {showDrawPad && (
                  <div className="mt-3">
                    <SignaturePad
                      onSave={(dataUrl) => {
                        setDraft((prev) => ({
                          ...prev,
                          signatory: { ...prev.signatory, signatureDataUrl: dataUrl },
                        }));
                        setShowDrawPad(false);
                      }}
                      onCancel={() => setShowDrawPad(false)}
                    />
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Bank Accounts */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <Building2 className="h-4 w-4 text-emerald-700" />
              Payment Bank Accounts (Constant)
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {([0, 1] as const).map((idx) => (
                <div
                  key={idx}
                  className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Bank Account {idx + 1}
                  </p>
                  {(
                    [
                      ['accountName', 'Account Name'],
                      ['accountNumber', 'Account Number'],
                      ['sortCode', 'Sort Code'],
                      ['swiftCode', 'Swift Code'],
                      ['bankName', 'Bank Name'],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <label className="mb-0.5 block text-[11px] font-medium text-slate-600">
                        {label}
                      </label>
                      <input
                        type="text"
                        value={draft.bankAccounts[idx][field]}
                        onChange={(e) => updateBank(idx, field, e.target.value)}
                        className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </section>

          {/* Footer Buttons */}
          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All to Defaults
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-emerald-800"
              >
                Save Settings
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
