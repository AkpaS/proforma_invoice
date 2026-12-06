import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { createSampleInvoice, DEFAULT_SETTINGS } from '../constants/defaults';
import { generateInvoicePdf, type PdfAssets } from './pdfGenerator';

function loadNodeAssets(): PdfAssets {
  const assetsDir = path.resolve(process.cwd(), 'public/assets');
  return {
    regularFontBytes: new Uint8Array(fs.readFileSync(path.join(assetsDir, 'fonts/cour.ttf'))),
    boldFontBytes: new Uint8Array(fs.readFileSync(path.join(assetsDir, 'fonts/courbd.ttf'))),
    letterheadHeaderPng: new Uint8Array(fs.readFileSync(path.join(assetsDir, 'letterhead-header.png'))),
    watermarkJpg: new Uint8Array(fs.readFileSync(path.join(assetsDir, 'watermark.jpg'))),
    signatureBytes: new Uint8Array(fs.readFileSync(path.join(assetsDir, 'default-signature.png'))),
    signatureMime: 'image/png',
  };
}

describe('generateInvoicePdf', () => {
  it('generates a valid 1-page A4 PDF for the sample invoice', async () => {
    const assets = loadNodeAssets();
    const sample = createSampleInvoice(DEFAULT_SETTINGS);
    const pdfBytes = await generateInvoicePdf(sample, DEFAULT_SETTINGS, assets);

    if (process.env.WRITE_SAMPLE_PDF) {
      fs.writeFileSync(process.env.WRITE_SAMPLE_PDF, pdfBytes);
    }

    expect(pdfBytes.length).toBeGreaterThan(10000);
    const header = Buffer.from(pdfBytes.slice(0, 5)).toString('ascii');
    expect(header).toBe('%PDF-');

    const loaded = await PDFDocument.load(pdfBytes);
    expect(loaded.getPageCount()).toBe(1);
    const { width, height } = loaded.getPage(0).getSize();
    expect(Math.round(width)).toBe(595);
    expect(Math.round(height)).toBe(842);
  });

  it('automatically paginates onto multiple branded pages for 25 line items', async () => {
    const assets = loadNodeAssets();
    const invoice = createSampleInvoice(DEFAULT_SETTINGS);
    invoice.items = Array.from({ length: 25 }, (_, i) => ({
      id: `item-${i + 1}`,
      description: `Product Item #${i + 1} — Veterinary Disinfectant 20L Drum`,
      quantity: 5 + i,
      unit: 'drums',
      unitPrice: 18500,
    }));

    const pdfBytes = await generateInvoicePdf(invoice, DEFAULT_SETTINGS, assets);
    const loaded = await PDFDocument.load(pdfBytes);
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(2);
  });
});
