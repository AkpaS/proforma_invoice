export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export interface RecipientInfo {
  addressedTo: string;
  companyName: string;
  addressLines: string;
  salutation: string;
}

export interface BankAccount {
  accountName: string;
  accountNumber: string;
  sortCode: string;
  swiftCode: string;
  bankName: string;
}

export interface SignatoryInfo {
  name: string;
  title: string;
  signatureDataUrl: string | null;
}

export interface InvoiceSettings {
  defaultVatRate: number;
  defaultShowSubtotal: boolean;
  bankAccounts: [BankAccount, BankAccount];
  signatory: SignatoryInfo;
}

export interface InvoiceData {
  id: string;
  invoiceDate: string; // YYYY-MM-DD
  documentTitle: string;
  recipient: RecipientInfo;
  items: LineItem[];
  vatRate: number;
  vatEnabled: boolean;
  showSubtotal: boolean;
  closingText: string;
}

export interface SavedInvoiceRecord {
  id: string;
  savedAt: string; // ISO timestamp
  grandTotal: number;
  invoice: InvoiceData;
}

export interface InvoiceTotals {
  subtotal: number;
  vatAmount: number;
  grandTotal: number;
}
