const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.mjs');

class PdfParseError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'PdfParseError';
    this.statusCode = statusCode;
  }
}

/**
 * Extracts raw and normalized text from a PDF file buffer using pdfjs-dist.
 * Validates the buffer signature, readability, and non-empty text content.
 *
 * @param {Buffer|Uint8Array} fileBuffer
 * @returns {Promise<{ fullText: string, cleanedText: string, lines: string[], numPages: number }>}
 */
async function extractTextFromPdf(fileBuffer) {
  if (!fileBuffer || !fileBuffer.length) {
    throw new PdfParseError('Uploaded PDF file is empty.', 400);
  }

  const buffer = Buffer.isBuffer(fileBuffer) ? fileBuffer : Buffer.from(fileBuffer);

  // Basic PDF magic bytes check (%PDF-)
  const header = buffer.subarray(0, 5).toString('ascii');
  if (header !== '%PDF-') {
    throw new PdfParseError('Invalid PDF file. Please upload a valid PDF document.', 400);
  }

  const pdfData = new Uint8Array(buffer);
  let pdf;

  try {
    const loadingTask = pdfjsLib.getDocument({
      data: pdfData,
      verbosity: 0
    });
    pdf = await loadingTask.promise;
  } catch (err) {
    throw new PdfParseError(
      'Could not read the PDF file. It may be corrupted or password-protected.',
      400
    );
  }

  if (!pdf || !pdf.numPages || pdf.numPages < 1) {
    throw new PdfParseError('The uploaded PDF contains no pages.', 400);
  }

  let fullText = '';
  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => (typeof item.str === 'string' ? item.str : ''))
        .join(' ');
      fullText += pageText + '\n';
    }
  } catch (err) {
    throw new PdfParseError('Failed to extract text from one or more PDF pages.', 400);
  }

  const cleanedText = fullText.replace(/\s+/g, ' ').trim();
  const lines = fullText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (!cleanedText) {
    throw new PdfParseError(
      'No readable text was found in this PDF. Please upload a text-based PDF (not a scanned image).',
      400
    );
  }

  return {
    fullText,
    cleanedText,
    lines,
    numPages: pdf.numPages
  };
}

module.exports = {
  extractTextFromPdf,
  PdfParseError
};
