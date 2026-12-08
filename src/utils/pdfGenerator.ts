import { PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type { InvoiceData, InvoiceSettings } from '../types/invoice';
import {
  BOLD_FONT_PATH,
  LETTERHEAD_HEADER_IMAGE_PATH,
  REGULAR_FONT_PATH,
  WATERMARK_IMAGE_PATH,
  withBaseUrl,
} from '../constants/defaults';
import {
  buildPdfFilename,
  calculateInvoiceTotals,
  calculateLineTotal,
  formatDateDDMMYYYY,
  formatNaira,
  formatQuantityDisplay,
  formatVatLabel,
} from './calculations';
import { amountToNairaWords } from './amountInWords';

export interface PdfAssets {
  regularFontBytes: Uint8Array;
  boldFontBytes: Uint8Array;
  letterheadHeaderPng: Uint8Array;
  watermarkJpg: Uint8Array;
  signatureBytes?: Uint8Array | null;
  signatureMime?: 'image/png' | 'image/jpeg';
}

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN_LEFT = 32;
const MARGIN_RIGHT = 32;
const CONTENT_WIDTH = A4_WIDTH - MARGIN_LEFT - MARGIN_RIGHT;
const BOTTOM_SAFE_Y = 48;

const BLACK = rgb(0, 0, 0);
const WHITE = rgb(1, 1, 1);
const SAGE_GREEN = rgb(0.533, 0.722, 0.451); // #88B873 matching official sample

async function fetchBytes(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load asset: ${url} (${res.status})`);
  }
  return new Uint8Array(await res.arrayBuffer());
}

function decodeDataUrl(dataUrl: string): { bytes: Uint8Array; mime: 'image/png' | 'image/jpeg' } | null {
  const match = /^data:(image\/(?:png|jpeg|jpg));base64,(.+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  const mime: 'image/png' | 'image/jpeg' = match[1].toLowerCase().includes('png')
    ? 'image/png'
    : 'image/jpeg';
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { bytes, mime };
}

export async function loadBrowserPdfAssets(signatureDataUrl: string | null): Promise<PdfAssets> {
  const [regularFontBytes, boldFontBytes, letterheadHeaderPng, watermarkJpg] = await Promise.all([
    fetchBytes(REGULAR_FONT_PATH),
    fetchBytes(BOLD_FONT_PATH),
    fetchBytes(LETTERHEAD_HEADER_IMAGE_PATH),
    fetchBytes(WATERMARK_IMAGE_PATH),
  ]);

  let signatureBytes: Uint8Array | null = null;
  let signatureMime: 'image/png' | 'image/jpeg' = 'image/png';

  if (signatureDataUrl) {
    if (signatureDataUrl.startsWith('data:')) {
      const decoded = decodeDataUrl(signatureDataUrl);
      if (decoded) {
        signatureBytes = decoded.bytes;
        signatureMime = decoded.mime;
      }
    } else {
      try {
        const resolvedUrl = withBaseUrl(signatureDataUrl);
        signatureBytes = await fetchBytes(resolvedUrl);
        signatureMime = resolvedUrl.toLowerCase().endsWith('.jpg') ||
          resolvedUrl.toLowerCase().endsWith('.jpeg')
          ? 'image/jpeg'
          : 'image/png';
      } catch {
        signatureBytes = null;
      }
    }
  }

  return {
    regularFontBytes,
    boldFontBytes,
    letterheadHeaderPng,
    watermarkJpg,
    signatureBytes,
    signatureMime,
  };
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        currentLine = candidate;
      } else if (!currentLine) {
        // Hard-break single long token
        let slice = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(slice + ch, fontSize) <= maxWidth) {
            slice += ch;
          } else {
            if (slice) lines.push(slice);
            slice = ch;
          }
        }
        currentLine = slice;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines.length > 0 ? lines : [''];
}

function drawBrandedPage(
  pdfDoc: PDFDocument,
  headerImage: PDFImage,
  watermarkImage: PDFImage,
): { page: PDFPage; bodyStartY: number } {
  const page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);

  // 1. Watermark in bottom-right corner (drawn first so all content sits above it)
  const wmTargetHeight = 300;
  const wmScale = wmTargetHeight / watermarkImage.height;
  const wmWidth = watermarkImage.width * wmScale;
  page.drawImage(watermarkImage, {
    x: A4_WIDTH - wmWidth,
    y: 12,
    width: wmWidth,
    height: wmTargetHeight,
    opacity: 0.92,
  });

  // 2. Crisp complete Griffin & Stettler Ltd. letterhead banner at the top
  const headerWidth = A4_WIDTH - 40;
  const headerScale = headerWidth / headerImage.width;
  const headerHeight = headerImage.height * headerScale;
  const headerY = A4_HEIGHT - 16 - headerHeight;
  page.drawImage(headerImage, {
    x: 20,
    y: headerY,
    width: headerWidth,
    height: headerHeight,
  });

  return { page, bodyStartY: headerY - 14 };
}

export async function generateInvoicePdf(
  invoice: InvoiceData,
  settings: InvoiceSettings,
  providedAssets?: PdfAssets,
): Promise<Uint8Array> {
  const assets = providedAssets ?? (await loadBrowserPdfAssets(settings.signatory.signatureDataUrl));

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const regularFont = await pdfDoc.embedFont(assets.regularFontBytes, { subset: true });
  const boldFont = await pdfDoc.embedFont(assets.boldFontBytes, { subset: true });
  const headerImage = await pdfDoc.embedPng(assets.letterheadHeaderPng);
  const watermarkImage = await pdfDoc.embedJpg(assets.watermarkJpg);

  let signatureImage: PDFImage | null = null;
  if (assets.signatureBytes && assets.signatureBytes.length > 0) {
    try {
      signatureImage =
        assets.signatureMime === 'image/jpeg'
          ? await pdfDoc.embedJpg(assets.signatureBytes)
          : await pdfDoc.embedPng(assets.signatureBytes);
    } catch {
      signatureImage = null;
    }
  }

  let { page, bodyStartY } = drawBrandedPage(pdfDoc, headerImage, watermarkImage);
  let cursorY = bodyStartY;

  const ensureSpace = (requiredHeight: number, onNewPage?: (newPage: PDFPage, startY: number) => number) => {
    if (cursorY - requiredHeight < BOTTOM_SAFE_Y) {
      const next = drawBrandedPage(pdfDoc, headerImage, watermarkImage);
      page = next.page;
      cursorY = next.bodyStartY - 8;
      if (onNewPage) {
        cursorY = onNewPage(page, cursorY);
      }
    }
  };

  // --- 1. Date (Right-aligned) ---
  const dateText = formatDateDDMMYYYY(invoice.invoiceDate);
  if (dateText) {
    const dateSize = 10;
    const dateWidth = regularFont.widthOfTextAtSize(dateText, dateSize);
    page.drawText(dateText, {
      x: A4_WIDTH - MARGIN_RIGHT - 12 - dateWidth,
      y: cursorY,
      size: dateSize,
      font: regularFont,
      color: BLACK,
    });
  }
  cursorY -= 20;

  // --- 2. Recipient Block ---
  const textSize = 10;
  const lineGap = 14;

  if (invoice.recipient.addressedTo.trim()) {
    page.drawText(invoice.recipient.addressedTo.trim(), {
      x: MARGIN_LEFT,
      y: cursorY,
      size: textSize,
      font: boldFont,
      color: BLACK,
    });
    cursorY -= lineGap;
  }

  if (invoice.recipient.companyName.trim()) {
    for (const line of wrapText(invoice.recipient.companyName.trim(), regularFont, textSize, CONTENT_WIDTH * 0.65)) {
      page.drawText(line, {
        x: MARGIN_LEFT,
        y: cursorY,
        size: textSize,
        font: regularFont,
        color: BLACK,
      });
      cursorY -= lineGap;
    }
  }

  if (invoice.recipient.addressLines.trim()) {
    const addrLines = wrapText(invoice.recipient.addressLines.trim(), regularFont, textSize, CONTENT_WIDTH * 0.65);
    for (const line of addrLines) {
      if (line) {
        page.drawText(line, {
          x: MARGIN_LEFT,
          y: cursorY,
          size: textSize,
          font: regularFont,
          color: BLACK,
        });
      }
      cursorY -= lineGap;
    }
  }

  // --- 3. Salutation ---
  cursorY -= 8;
  if (invoice.recipient.salutation.trim()) {
    page.drawText(invoice.recipient.salutation.trim(), {
      x: MARGIN_LEFT,
      y: cursorY,
      size: textSize,
      font: regularFont,
      color: BLACK,
    });
    cursorY -= 16;
  }

  // --- 4. Centered Document Title with Sage Green Highlight ---
  const titleText = (invoice.documentTitle || 'PROFORMA INVOICE').trim().toUpperCase();
  const titleSize = 10.5;
  const titleWidth = boldFont.widthOfTextAtSize(titleText, titleSize);
  const titlePadX = 4;
  const titlePadY = 2.5;
  const titleBoxWidth = titleWidth + titlePadX * 2;
  const titleBoxHeight = titleSize + titlePadY * 2;
  const titleBoxX = (A4_WIDTH - titleBoxWidth) / 2;

  page.drawRectangle({
    x: titleBoxX,
    y: cursorY - titlePadY - 1.5,
    width: titleBoxWidth,
    height: titleBoxHeight + 1.5,
    color: SAGE_GREEN,
  });
  page.drawText(titleText, {
    x: titleBoxX + titlePadX,
    y: cursorY + 0.5,
    size: titleSize,
    font: boldFont,
    color: BLACK,
  });
  cursorY -= 16;

  // --- 5. Items Table ---
  const colWidths = [38, 212, 68, 98, CONTENT_WIDTH - (38 + 212 + 68 + 98)];
  const colX: number[] = [];
  let accX = MARGIN_LEFT;
  for (const w of colWidths) {
    colX.push(accX);
    accX += w;
  }

  const drawTableHeader = (targetPage: PDFPage, startY: number): number => {
    const headerRowH = 40;
    const rowBottomY = startY - headerRowH;

    // Sage green fill
    targetPage.drawRectangle({
      x: MARGIN_LEFT,
      y: rowBottomY,
      width: CONTENT_WIDTH,
      height: headerRowH,
      color: SAGE_GREEN,
      borderColor: BLACK,
      borderWidth: 0.9,
    });

    // Vertical column dividers
    for (let i = 1; i < colX.length; i += 1) {
      targetPage.drawLine({
        start: { x: colX[i], y: startY },
        end: { x: colX[i], y: rowBottomY },
        thickness: 0.9,
        color: BLACK,
      });
    }

    const headers = [
      ['S/N'],
      ['PRODUCT DESCRIPTION'],
      ['QTY'],
      ['UNIT PRICE', '₦'],
      ['TOTAL AMOUNT ₦'],
    ];

    const headerFontSize = 9.5;
    for (let i = 0; i < headers.length; i += 1) {
      const cellLines = headers[i];
      let textY = startY - 13;
      for (const line of cellLines) {
        targetPage.drawText(line, {
          x: colX[i] + 5,
          y: textY,
          size: headerFontSize,
          font: boldFont,
          color: BLACK,
        });
        textY -= 13;
      }
    }

    return rowBottomY;
  };

  cursorY = drawTableHeader(page, cursorY);

  const itemsToRender = invoice.items.length > 0 ? invoice.items : [];
  const cellFontSize = 9.5;
  const cellLineHeight = 13;

  itemsToRender.forEach((item, index) => {
    const descLines = wrapText(item.description || '-', regularFont, cellFontSize, colWidths[1] - 10);
    const qtyText = formatQuantityDisplay(item.quantity, item.unit);
    const qtyLines = wrapText(qtyText, regularFont, cellFontSize, colWidths[2] - 10);
    const unitPriceText = formatNaira(item.unitPrice);
    const lineTotalText = formatNaira(calculateLineTotal(item.quantity, item.unitPrice));

    const maxLines = Math.max(descLines.length, qtyLines.length, 1);
    const rowHeight = Math.max(26, maxLines * cellLineHeight + 12);

    ensureSpace(rowHeight, (newPage, startY) => drawTableHeader(newPage, startY));

    const rowBottomY = cursorY - rowHeight;

    // Row rectangle
    page.drawRectangle({
      x: MARGIN_LEFT,
      y: rowBottomY,
      width: CONTENT_WIDTH,
      height: rowHeight,
      color: WHITE,
      borderColor: BLACK,
      borderWidth: 0.9,
    });

    // Vertical column dividers
    for (let i = 1; i < colX.length; i += 1) {
      page.drawLine({
        start: { x: colX[i], y: cursorY },
        end: { x: colX[i], y: rowBottomY },
        thickness: 0.9,
        color: BLACK,
      });
    }

    const firstLineY = cursorY - 14;

    // S/N (Bold)
    page.drawText(String(index + 1), {
      x: colX[0] + 5,
      y: firstLineY,
      size: cellFontSize,
      font: boldFont,
      color: BLACK,
    });

    // Product Description
    descLines.forEach((line, lIdx) => {
      page.drawText(line, {
        x: colX[1] + 5,
        y: firstLineY - lIdx * cellLineHeight,
        size: cellFontSize,
        font: regularFont,
        color: BLACK,
      });
    });

    // QTY
    qtyLines.forEach((line, lIdx) => {
      page.drawText(line, {
        x: colX[2] + 5,
        y: firstLineY - lIdx * cellLineHeight,
        size: cellFontSize,
        font: regularFont,
        color: BLACK,
      });
    });

    // Unit Price
    page.drawText(unitPriceText, {
      x: colX[3] + 5,
      y: firstLineY,
      size: cellFontSize,
      font: regularFont,
      color: BLACK,
    });

    // Line Total
    page.drawText(lineTotalText, {
      x: colX[4] + 5,
      y: firstLineY,
      size: cellFontSize,
      font: regularFont,
      color: BLACK,
    });

    cursorY = rowBottomY;
  });

  // --- 6. Summary Rows (Right-aligned under Unit Price & Total Amount columns) ---
  const totals = calculateInvoiceTotals(invoice.items, invoice.vatRate, invoice.vatEnabled);
  const summaryRows: { label: string; value: string }[] = [];

  if (invoice.showSubtotal) {
    summaryRows.push({
      label: 'SUBTOTAL ₦',
      value: formatNaira(totals.subtotal),
    });
  }
  if (invoice.vatEnabled) {
    summaryRows.push({
      label: formatVatLabel(invoice.vatRate),
      value: formatNaira(totals.vatAmount),
    });
  }
  summaryRows.push({
    label: 'TOTAL ₦',
    value: formatNaira(totals.grandTotal),
  });

  const summaryRowH = 30;
  const summaryStartX = colX[3];
  const summaryTotalW = colWidths[3] + colWidths[4];

  ensureSpace(summaryRows.length * summaryRowH + 10);

  for (const row of summaryRows) {
    const rowBottomY = cursorY - summaryRowH;

    page.drawRectangle({
      x: summaryStartX,
      y: rowBottomY,
      width: summaryTotalW,
      height: summaryRowH,
      color: SAGE_GREEN,
      borderColor: BLACK,
      borderWidth: 0.9,
    });

    page.drawLine({
      start: { x: colX[4], y: cursorY },
      end: { x: colX[4], y: rowBottomY },
      thickness: 0.9,
      color: BLACK,
    });

    const textY = cursorY - 14;
    page.drawText(row.label, {
      x: colX[3] + 5,
      y: textY,
      size: cellFontSize,
      font: boldFont,
      color: BLACK,
    });
    page.drawText(row.value, {
      x: colX[4] + 5,
      y: textY,
      size: cellFontSize,
      font: boldFont,
      color: BLACK,
    });

    cursorY = rowBottomY;
  }

  // --- 7. Amount in Words ---
  cursorY -= 26;
  const wordsLabel = 'Amount in words:';
  const wordsText = amountToNairaWords(totals.grandTotal);
  const wordsSize = 9.5;
  const labelW = boldFont.widthOfTextAtSize(wordsLabel, wordsSize);

  // Measure wrapped amount in words (first line starts after label, subsequent lines start at MARGIN_LEFT)
  const firstLineAvail = CONTENT_WIDTH - (labelW + 14);
  const wordsTokens = wordsText.split(/\s+/);
  const wordsLines: string[] = [];
  let lineBuf = '';
  let isFirstLine = true;

  for (const token of wordsTokens) {
    const limit = isFirstLine ? firstLineAvail : CONTENT_WIDTH;
    const candidate = lineBuf ? `${lineBuf} ${token}` : token;
    if (boldFont.widthOfTextAtSize(candidate, wordsSize) <= limit) {
      lineBuf = candidate;
    } else {
      if (lineBuf) wordsLines.push(lineBuf);
      lineBuf = token;
      isFirstLine = false;
    }
  }
  if (lineBuf) wordsLines.push(lineBuf);

  ensureSpace(wordsLines.length * 15 + 24);

  // Green pill behind "Amount in words:"
  page.drawRectangle({
    x: MARGIN_LEFT,
    y: cursorY - 3.5,
    width: labelW + 4,
    height: wordsSize + 5,
    color: SAGE_GREEN,
  });
  page.drawText(wordsLabel, {
    x: MARGIN_LEFT + 2,
    y: cursorY,
    size: wordsSize,
    font: boldFont,
    color: BLACK,
  });

  wordsLines.forEach((line, idx) => {
    page.drawText(line, {
      x: idx === 0 ? MARGIN_LEFT + labelW + 12 : MARGIN_LEFT,
      y: cursorY - idx * 14,
      size: wordsSize,
      font: boldFont,
      color: BLACK,
    });
  });

  cursorY -= wordsLines.length * 14 + 14;

  // --- 8. Details of Account for Payment ---
  const bankBlockHeight = 118;
  ensureSpace(bankBlockHeight);

  const bankHeader = 'Details of Account for Payment: -';
  const bankHeaderW = boldFont.widthOfTextAtSize(bankHeader, wordsSize);
  page.drawRectangle({
    x: MARGIN_LEFT,
    y: cursorY - 3.5,
    width: bankHeaderW + 4,
    height: wordsSize + 5,
    color: SAGE_GREEN,
  });
  page.drawText(bankHeader, {
    x: MARGIN_LEFT + 2,
    y: cursorY,
    size: wordsSize,
    font: boldFont,
    color: BLACK,
  });

  cursorY -= 20;
  const bankStartY = cursorY;
  const bankFontSize = 9.5;
  const bankLineGap = 16;
  const dividerX = MARGIN_LEFT + CONTENT_WIDTH * 0.5;
  const leftColX = MARGIN_LEFT + 6;
  const rightColX = dividerX + 8;

  const drawBankColumn = (colStartX: number, account: InvoiceSettings['bankAccounts'][number]) => {
    const entries: [string, string][] = [
      ['Account Name: ', account.accountName],
      ['Account Number: ', account.accountNumber],
      ['Sort Code: ', account.sortCode],
      ['Swift Code: ', account.swiftCode],
      ['Bank: ', account.bankName],
    ];
    let y = bankStartY;
    for (const [label, value] of entries) {
      page.drawText(label, {
        x: colStartX,
        y,
        size: bankFontSize,
        font: boldFont,
        color: BLACK,
      });
      const labelWidth = boldFont.widthOfTextAtSize(label, bankFontSize);
      page.drawText(value || '-', {
        x: colStartX + labelWidth,
        y,
        size: bankFontSize,
        font: regularFont,
        color: BLACK,
      });
      y -= bankLineGap;
    }
    return y;
  };

  const bankEndY = drawBankColumn(leftColX, settings.bankAccounts[0]);
  drawBankColumn(rightColX, settings.bankAccounts[1]);

  // Center vertical divider line between the two bank accounts
  page.drawLine({
    start: { x: dividerX, y: bankStartY + 10 },
    end: { x: dividerX, y: bankEndY + 4 },
    thickness: 0.9,
    color: BLACK,
  });

  cursorY = bankEndY - 14;

  // --- 9. Closing & Authorizing Signature ---
  const sigBlockHeight = 115;
  ensureSpace(sigBlockHeight);

  if (invoice.closingText.trim()) {
    page.drawText(invoice.closingText.trim(), {
      x: MARGIN_LEFT,
      y: cursorY,
      size: textSize,
      font: regularFont,
      color: BLACK,
    });
    cursorY -= 12;
  }

  if (signatureImage) {
    const maxSigW = 105;
    const maxSigH = 48;
    const scale = Math.min(maxSigW / signatureImage.width, maxSigH / signatureImage.height, 1.15);
    const sigW = signatureImage.width * scale;
    const sigH = signatureImage.height * scale;
    page.drawImage(signatureImage, {
      x: MARGIN_LEFT + 6,
      y: cursorY - sigH,
      width: sigW,
      height: sigH,
    });
    cursorY -= sigH + 14;
  } else {
    cursorY -= 44;
  }

  if (settings.signatory.name.trim()) {
    page.drawText(settings.signatory.name.trim(), {
      x: MARGIN_LEFT,
      y: cursorY,
      size: textSize,
      font: boldFont,
      color: BLACK,
    });
    cursorY -= 16;
  }

  if (settings.signatory.title.trim()) {
    page.drawText(settings.signatory.title.trim(), {
      x: MARGIN_LEFT,
      y: cursorY,
      size: textSize,
      font: regularFont,
      color: BLACK,
    });
  }

  return pdfDoc.save();
}

export async function downloadInvoicePdf(
  invoice: InvoiceData,
  settings: InvoiceSettings,
): Promise<string> {
  const bytes = await generateInvoicePdf(invoice, settings);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const filename = buildPdfFilename(
    invoice.documentTitle,
    invoice.recipient.companyName,
    invoice.invoiceDate,
  );

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);

  return filename;
}
