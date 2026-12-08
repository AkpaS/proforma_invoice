import type { InvoiceData, InvoiceSettings } from '../types/invoice';

export const ADDRESSED_TO_PRESETS = [
  'The Managing Director,',
  'The General Manager,',
  'The Procurement Manager,',
  'The Finance Director,',
  'The Director,',
];

export const SALUTATION_PRESETS = [
  'Dear Sir,',
  'Dear Madam,',
  'Dear Sir/Madam,',
];

export const TITLE_PRESETS = [
  'PROFORMA INVOICE',
  'INVOICE',
  'COMMERCIAL INVOICE',
  'QUOTATION',
];

export const UNIT_PRESETS = ['', 'L', 'pcs', 'kg', 'g', 'bags', 'cartons', 'packs', 'bottles', 'drums', 'boxes'];

const BASE_URL =
  typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL
    ? import.meta.env.BASE_URL
    : '/';

export function withBaseUrl(assetPath: string): string {
  if (!assetPath) return assetPath;
  if (
    assetPath.startsWith('data:') ||
    assetPath.startsWith('http://') ||
    assetPath.startsWith('https://') ||
    assetPath.startsWith('blob:')
  ) {
    return assetPath;
  }
  const normalizedBase = BASE_URL.endsWith('/') ? BASE_URL : `${BASE_URL}/`;
  if (assetPath.startsWith(normalizedBase)) {
    return assetPath;
  }
  const stripped = assetPath.replace(/^\/+/, '');
  return `${normalizedBase}${stripped}`;
}

export const DEFAULT_SIGNATURE_PATH = withBaseUrl('assets/default-signature.png');
export const LETTERHEAD_PDF_PATH = withBaseUrl('assets/letterhead-template.pdf');
export const LETTERHEAD_HEADER_IMAGE_PATH = withBaseUrl('assets/letterhead-header.png');
export const WATERMARK_IMAGE_PATH = withBaseUrl('assets/watermark.jpg');
export const REGULAR_FONT_PATH = withBaseUrl('assets/fonts/cour.ttf');
export const BOLD_FONT_PATH = withBaseUrl('assets/fonts/courbd.ttf');

export const DEFAULT_SETTINGS: InvoiceSettings = {
  defaultVatRate: 7.5,
  defaultShowSubtotal: true,
  bankAccounts: [
    {
      accountName: 'Griffin & Stettler Ltd.',
      accountNumber: '1922000155',
      sortCode: '050080821',
      swiftCode: 'ECOCNGLA',
      bankName: 'Ecobank Nigeria Plc',
    },
    {
      accountName: 'Griffin & Stettler Ltd.',
      accountNumber: '1015240519',
      sortCode: '057080251',
      swiftCode: 'ZEIBNGLA',
      bankName: 'Zenith Bank Plc',
    },
  ],
  signatory: {
    name: 'Isaac OTENG',
    title: 'Product Services Manager',
    signatureDataUrl: DEFAULT_SIGNATURE_PATH,
  },
};

export function getTodayIsoDate(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function createEmptyInvoice(settings: InvoiceSettings): InvoiceData {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `inv-${Date.now()}`,
    invoiceDate: getTodayIsoDate(),
    documentTitle: 'PROFORMA INVOICE',
    recipient: {
      addressedTo: 'The Managing Director,',
      companyName: '',
      addressLines: '',
      salutation: 'Dear Sir,',
    },
    items: [
      {
        id: `item-${Date.now()}-1`,
        description: '',
        quantity: 1,
        unit: '',
        unitPrice: 0,
      },
    ],
    vatRate: settings.defaultVatRate,
    vatEnabled: true,
    showSubtotal: settings.defaultShowSubtotal,
    closingText: 'Thank you.',
  };
}

export function createSampleInvoice(settings: InvoiceSettings): InvoiceData {
  return {
    id: `sample-${Date.now()}`,
    invoiceDate: '2026-11-30',
    documentTitle: 'PROFORMA INVOICE',
    recipient: {
      addressedTo: 'The Managing Director,',
      companyName: 'An Nur Farm Ltd,',
      addressLines: 'Ilemona, Via Offa,\nKwara State.',
      salutation: 'Dear Sir,',
    },
    items: [
      {
        id: 'sample-item-1',
        description: '80 Litres Kenosept L',
        quantity: 80,
        unit: 'L',
        unitPrice: 26000,
      },
    ],
    vatRate: settings.defaultVatRate,
    vatEnabled: true,
    showSubtotal: settings.defaultShowSubtotal,
    closingText: 'Thank you.',
  };
}
