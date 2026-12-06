import React, { useState } from 'react';
import {
  Download,
  Settings,
  History,
  FilePlus2,
  Save,
  Printer,
  FileCheck2,
  Eye,
  Edit3,
  Loader2,
} from 'lucide-react';
import type { InvoiceData, InvoiceSettings, SavedInvoiceRecord } from './types/invoice';
import {
  createEmptyInvoice,
  createSampleInvoice,
  DEFAULT_SETTINGS,
  getTodayIsoDate,
} from './constants/defaults';
import { useLocalStorage } from './hooks/useLocalStorage';
import { calculateInvoiceTotals } from './utils/calculations';
import { downloadInvoicePdf } from './utils/pdfGenerator';
import { InvoiceForm } from './components/InvoiceForm';
import { InvoicePreview } from './components/InvoicePreview';
import { SettingsModal } from './components/SettingsModal';
import { HistoryDrawer } from './components/HistoryDrawer';

export const App: React.FC = () => {
  const [settings, setSettings] = useLocalStorage<InvoiceSettings>(
    'gs_invoice_settings_v1',
    DEFAULT_SETTINGS,
  );
  const [history, setHistory] = useLocalStorage<SavedInvoiceRecord[]>(
    'gs_invoice_history_v1',
    [],
  );
  const [invoice, setInvoice] = useState<InvoiceData>(() => createSampleInvoice(settings));

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [isGenerating, setIsGenerating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3500);
  };

  const saveToHistory = (targetInvoice: InvoiceData, silent = false) => {
    const totals = calculateInvoiceTotals(
      targetInvoice.items,
      targetInvoice.vatRate,
      targetInvoice.vatEnabled,
    );
    const record: SavedInvoiceRecord = {
      id: targetInvoice.id,
      savedAt: new Date().toISOString(),
      grandTotal: totals.grandTotal,
      invoice: structuredClone(targetInvoice),
    };
    setHistory((prev) => [record, ...prev.filter((item) => item.id !== record.id)].slice(0, 50));
    if (!silent) {
      showToast('Invoice saved to browser history.');
    }
  };

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    try {
      const filename = await downloadInvoicePdf(invoice, settings);
      saveToHistory(invoice, true);
      showToast(`Downloaded ${filename}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PDF export failed';
      showToast(`Error: ${msg}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleNewInvoice = () => {
    setInvoice(createEmptyInvoice(settings));
    showToast('Started a fresh blank invoice.');
  };

  const handleLoadSample = () => {
    setInvoice(createSampleInvoice(settings));
    showToast('Loaded sample An Nur Farm Ltd invoice.');
  };

  const handleSaveDefaultVat = (newVatRate: number) => {
    setSettings((prev) => ({ ...prev, defaultVatRate: newVatRate }));
    showToast(`Default VAT rate updated to ${newVatRate}%.`);
  };

  const handleSaveSettings = (nextSettings: InvoiceSettings) => {
    setSettings(nextSettings);
    setInvoice((prev) => ({
      ...prev,
      vatRate: nextSettings.defaultVatRate,
      showSubtotal: nextSettings.defaultShowSubtotal,
    }));
    showToast('Settings saved.');
  };

  const handleLoadHistoryRecord = (record: SavedInvoiceRecord) => {
    setInvoice(structuredClone(record.invoice));
    showToast(`Opened invoice for ${record.invoice.recipient.companyName || 'Untitled Client'}.`);
  };

  const handleDuplicateHistoryRecord = (record: SavedInvoiceRecord) => {
    const copy = structuredClone(record.invoice);
    copy.id = crypto.randomUUID ? crypto.randomUUID() : `inv-${Date.now()}`;
    copy.invoiceDate = getTodayIsoDate();
    setInvoice(copy);
    showToast('Duplicated invoice with today’s date.');
  };

  const handleDeleteHistoryRecord = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Top Toolbar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 text-sm font-bold text-white shadow-2xs">
              G&amp;S
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-900 sm:text-base">
                Griffin &amp; Stettler Ltd.
              </h1>
              <p className="text-[11px] text-slate-500">
                Proforma Invoice Generator &middot; PDF Export
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleNewInvoice}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              title="Start new blank invoice"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New</span>
            </button>

            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              title="Load An Nur Farm sample data"
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Sample</span>
            </button>

            <button
              type="button"
              onClick={() => saveToHistory(invoice)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              title="Save invoice to local history"
            >
              <Save className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Save</span>
            </button>

            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <History className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">History</span>
              {history.length > 0 && (
                <span className="rounded-full bg-emerald-100 px-1.5 py-0.2 text-[10px] font-bold text-emerald-800">
                  {history.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Settings</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              title="Print invoice"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Print</span>
            </button>

            <button
              type="button"
              disabled={isGenerating}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-70"
            >
              {isGenerating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              Download PDF
            </button>
          </div>
        </div>

        {/* Mobile Edit / Preview Switcher */}
        <div className="flex border-t border-slate-200 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileTab('edit')}
            className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-semibold ${
              mobileTab === 'edit'
                ? 'border-b-2 border-emerald-700 text-emerald-800'
                : 'text-slate-500'
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Details
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('preview')}
            className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-semibold ${
              mobileTab === 'preview'
                ? 'border-b-2 border-emerald-700 text-emerald-800'
                : 'text-slate-500'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Live A4 Preview
          </button>
        </div>
      </header>

      {/* Main Split-Screen Workspace */}
      <main className="mx-auto grid max-w-[1600px] grid-cols-1 gap-6 px-4 pt-5 sm:px-6 lg:grid-cols-12">
        {/* Left: Form Editor */}
        <div
          className={`no-print lg:col-span-5 ${
            mobileTab === 'edit' ? 'block' : 'hidden lg:block'
          }`}
        >
          <InvoiceForm
            invoice={invoice}
            settings={settings}
            onChange={setInvoice}
            onSaveDefaultVat={handleSaveDefaultVat}
          />
        </div>

        {/* Right: Live A4 Preview */}
        <div
          className={`lg:col-span-7 ${
            mobileTab === 'preview' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="lg:sticky lg:top-[76px]">
            <div className="no-print mb-2.5 flex items-center justify-between px-1">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Live A4 Document Preview
              </span>
              <span className="text-xs text-slate-500">
                Signatory: <strong className="text-slate-700">{settings.signatory.name}</strong>
              </span>
            </div>
            <InvoicePreview invoice={invoice} settings={settings} />
          </div>
        </div>
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed right-5 bottom-5 z-50 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Modals & Drawers */}
      <SettingsModal
        key={isSettingsOpen ? 'open' : 'closed'}
        isOpen={isSettingsOpen}
        settings={settings}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSaveSettings}
      />

      <HistoryDrawer
        isOpen={isHistoryOpen}
        records={history}
        onClose={() => setIsHistoryOpen(false)}
        onLoad={handleLoadHistoryRecord}
        onDuplicate={handleDuplicateHistoryRecord}
        onDelete={handleDeleteHistoryRecord}
      />
    </div>
  );
};

export default App;
