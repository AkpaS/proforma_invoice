import React, { useEffect, useRef, useState } from 'react';
import type { InvoiceData, InvoiceSettings } from '../types/invoice';
import {
  LETTERHEAD_HEADER_IMAGE_PATH,
  WATERMARK_IMAGE_PATH,
  withBaseUrl,
} from '../constants/defaults';
import {
  calculateInvoiceTotals,
  calculateLineTotal,
  formatDateDDMMYYYY,
  formatNaira,
  formatQuantityDisplay,
  formatVatLabel,
} from '../utils/calculations';
import { amountToNairaWords } from '../utils/amountInWords';

interface InvoicePreviewProps {
  invoice: InvoiceData;
  settings: InvoiceSettings;
}

const SHEET_WIDTH_PX = 794; // 210mm @ 96dpi
const SHEET_MIN_HEIGHT_PX = 1123; // 297mm @ 96dpi

export const InvoicePreview: React.FC<InvoicePreviewProps> = ({ invoice, settings }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.75);
  const [sheetHeight, setSheetHeight] = useState(SHEET_MIN_HEIGHT_PX);

  useEffect(() => {
    const updateScale = () => {
      if (!containerRef.current) return;
      const available = containerRef.current.clientWidth - 32;
      const nextScale = Math.min(1, Math.max(0.35, available / SHEET_WIDTH_PX));
      setScale(nextScale);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!sheetRef.current) return;
    const observer = new ResizeObserver(() => {
      if (sheetRef.current) {
        setSheetHeight(Math.max(SHEET_MIN_HEIGHT_PX, sheetRef.current.scrollHeight));
      }
    });
    observer.observe(sheetRef.current);
    return () => observer.disconnect();
  }, []);

  const totals = calculateInvoiceTotals(invoice.items, invoice.vatRate, invoice.vatEnabled);
  const amountWords = amountToNairaWords(totals.grandTotal);
  const addressLines = invoice.recipient.addressLines
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  return (
    <div ref={containerRef} className="flex w-full justify-center pb-8">
      <div
        style={{
          width: `${SHEET_WIDTH_PX * scale}px`,
          height: `${sheetHeight * scale}px`,
        }}
        className="relative"
      >
        <div
          ref={sheetRef}
          style={{
            width: `${SHEET_WIDTH_PX}px`,
            minHeight: `${SHEET_MIN_HEIGHT_PX}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          className="print-only-sheet invoice-font relative overflow-hidden bg-white text-[13.2px] leading-[1.42] text-black shadow-xl ring-1 ring-slate-300"
        >
          {/* Watermark (bottom-right, behind content) */}
          <img
            src={WATERMARK_IMAGE_PATH}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-3 z-0 w-[235px] select-none opacity-90"
          />

          {/* Main Foreground Content */}
          <div className="relative z-10 px-[42px] pt-[20px] pb-[48px]">
            {/* Complete Letterhead Banner */}
            <div className="-mx-[16px] mb-[12px]">
              <img
                src={LETTERHEAD_HEADER_IMAGE_PATH}
                alt="Griffin & Stettler Ltd. Letterhead"
                className="w-full object-contain"
              />
            </div>

            {/* Date (Right-aligned) */}
            <div className="mb-[14px] pr-[16px] text-right">
              {formatDateDDMMYYYY(invoice.invoiceDate)}
            </div>

            {/* Recipient Block */}
            <div className="mb-[18px] max-w-[68%] space-y-0.5">
              {invoice.recipient.addressedTo.trim() && (
                <p className="font-bold">{invoice.recipient.addressedTo}</p>
              )}
              {invoice.recipient.companyName.trim() && (
                <p>{invoice.recipient.companyName}</p>
              )}
              {addressLines.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>

            {/* Salutation */}
            {invoice.recipient.salutation.trim() && (
              <p className="mb-[10px]">{invoice.recipient.salutation}</p>
            )}

            {/* Centered Document Title */}
            <div className="mb-[14px] text-center">
              <span
                style={{ backgroundColor: '#88B873' }}
                className="inline-block px-1.5 py-0.5 text-[14px] font-bold tracking-wide text-black uppercase"
              >
                {invoice.documentTitle.trim() || 'PROFORMA INVOICE'}
              </span>
            </div>

            {/* Products Table */}
            <table className="w-full border-collapse text-[12.6px]">
              <thead>
                <tr style={{ backgroundColor: '#88B873' }} className="text-left font-bold">
                  <th className="w-[7%] border border-black px-2 py-2 align-top">S/N</th>
                  <th className="w-[40%] border border-black px-2 py-2 align-top">
                    PRODUCT DESCRIPTION
                  </th>
                  <th className="w-[13%] border border-black px-2 py-2 align-top">QTY</th>
                  <th className="w-[18.5%] border border-black px-2 py-2 align-top">
                    UNIT PRICE
                    <br />₦
                  </th>
                  <th className="w-[21.5%] border border-black px-2 py-2 align-top">
                    TOTAL AMOUNT ₦
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={item.id} className="bg-white/95">
                    <td className="border border-black px-2 py-2 align-top font-bold">
                      {index + 1}
                    </td>
                    <td className="border border-black px-2 py-2 align-top whitespace-pre-wrap break-words">
                      {item.description || '—'}
                    </td>
                    <td className="border border-black px-2 py-2 align-top">
                      {formatQuantityDisplay(item.quantity, item.unit)}
                    </td>
                    <td className="border border-black px-2 py-2 align-top">
                      {formatNaira(item.unitPrice)}
                    </td>
                    <td className="border border-black px-2 py-2 align-top">
                      {formatNaira(calculateLineTotal(item.quantity, item.unitPrice))}
                    </td>
                  </tr>
                ))}

                {/* Summary Rows right-aligned under Unit Price & Total Amount */}
                {invoice.showSubtotal && (
                  <tr className="font-bold">
                    <td colSpan={3} className="border-0 bg-transparent" />
                    <td
                      style={{ backgroundColor: '#88B873' }}
                      className="border border-black px-2 py-2.5 align-top"
                    >
                      SUBTOTAL ₦
                    </td>
                    <td
                      style={{ backgroundColor: '#88B873' }}
                      className="border border-black px-2 py-2.5 align-top"
                    >
                      {formatNaira(totals.subtotal)}
                    </td>
                  </tr>
                )}

                {invoice.vatEnabled && (
                  <tr className="font-bold">
                    <td colSpan={3} className="border-0 bg-transparent" />
                    <td
                      style={{ backgroundColor: '#88B873' }}
                      className="border border-black px-2 py-2.5 align-top"
                    >
                      {formatVatLabel(invoice.vatRate)}
                    </td>
                    <td
                      style={{ backgroundColor: '#88B873' }}
                      className="border border-black px-2 py-2.5 align-top"
                    >
                      {formatNaira(totals.vatAmount)}
                    </td>
                  </tr>
                )}

                <tr className="font-bold">
                  <td colSpan={3} className="border-0 bg-transparent" />
                  <td
                    style={{ backgroundColor: '#88B873' }}
                    className="border border-black px-2 py-2.5 align-top"
                  >
                    TOTAL ₦
                  </td>
                  <td
                    style={{ backgroundColor: '#88B873' }}
                    className="border border-black px-2 py-2.5 align-top"
                  >
                    {formatNaira(totals.grandTotal)}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Amount in Words */}
            <div className="mt-[28px] text-[12.8px] leading-[1.5]">
              <span
                style={{ backgroundColor: '#88B873' }}
                className="mr-3 inline-block px-1 py-0.5 font-bold"
              >
                Amount in words:
              </span>
              <span className="font-bold">{amountWords}</span>
            </div>

            {/* Details of Account for Payment */}
            <div className="mt-[18px]">
              <div className="mb-[14px]">
                <span
                  style={{ backgroundColor: '#88B873' }}
                  className="inline-block px-1 py-0.5 text-[12.8px] font-bold"
                >
                  Details of Account for Payment: -
                </span>
              </div>

              <div className="grid grid-cols-2 text-[12.5px] leading-[1.75]">
                <div className="border-r border-black pr-4 pl-2">
                  <p>
                    <span className="font-bold">Account Name:</span>{' '}
                    {settings.bankAccounts[0].accountName}
                  </p>
                  <p>
                    <span className="font-bold">Account Number:</span>{' '}
                    {settings.bankAccounts[0].accountNumber}
                  </p>
                  <p>
                    <span className="font-bold">Sort Code:</span>{' '}
                    {settings.bankAccounts[0].sortCode}
                  </p>
                  <p>
                    <span className="font-bold">Swift Code:</span>{' '}
                    {settings.bankAccounts[0].swiftCode}
                  </p>
                  <p>
                    <span className="font-bold">Bank:</span>{' '}
                    {settings.bankAccounts[0].bankName}
                  </p>
                </div>
                <div className="pl-3">
                  <p>
                    <span className="font-bold">Account Name:</span>{' '}
                    {settings.bankAccounts[1].accountName}
                  </p>
                  <p>
                    <span className="font-bold">Account Number:</span>{' '}
                    {settings.bankAccounts[1].accountNumber}
                  </p>
                  <p>
                    <span className="font-bold">Sort Code:</span>{' '}
                    {settings.bankAccounts[1].sortCode}
                  </p>
                  <p>
                    <span className="font-bold">Swift Code:</span>{' '}
                    {settings.bankAccounts[1].swiftCode}
                  </p>
                  <p>
                    <span className="font-bold">Bank:</span>{' '}
                    {settings.bankAccounts[1].bankName}
                  </p>
                </div>
              </div>
            </div>

            {/* Closing & Authorizing Signature */}
            <div className="mt-[28px] text-[13px]">
              {invoice.closingText.trim() && <p className="mb-2">{invoice.closingText}</p>}
              <div className="my-2 flex h-[62px] items-center">
                {settings.signatory.signatureDataUrl && (
                  <img
                    src={withBaseUrl(settings.signatory.signatureDataUrl)}
                    alt={`${settings.signatory.name} Signature`}
                    className="max-h-[58px] max-w-[140px] object-contain"
                  />
                )}
              </div>
              {settings.signatory.name.trim() && (
                <p className="font-bold">{settings.signatory.name}</p>
              )}
              {settings.signatory.title.trim() && (
                <p className="mt-1">{settings.signatory.title}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
