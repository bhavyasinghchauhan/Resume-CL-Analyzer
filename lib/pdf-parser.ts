export class PdfError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
    this.name = 'PdfError';
  }
}

export const MAX_PDF_BYTES = 5 * 1024 * 1024;

export async function extractPdfText(buffer: Buffer): Promise<string> {
  if (!buffer || buffer.length === 0) {
    throw new PdfError('PDF file is empty.', 'EMPTY_FILE');
  }
  if (buffer.length > MAX_PDF_BYTES) {
    throw new PdfError('PDF exceeds the 5MB size limit.', 'FILE_TOO_LARGE');
  }
  if (buffer.slice(0, 4).toString() !== '%PDF') {
    throw new PdfError('Unable to read PDF. Please upload a valid resume file.', 'INVALID_PDF');
  }

  let pdfParse: (data: Buffer) => Promise<{ text: string }>;
  try {
    const mod = await import('pdf-parse/lib/pdf-parse.js');
    pdfParse = (mod as unknown as { default: typeof pdfParse }).default ||
      (mod as unknown as typeof pdfParse);
  } catch (err) {
    console.error('pdf-parse import failed:', err);
    throw new PdfError('PDF parser unavailable on the server.', 'PARSER_UNAVAILABLE');
  }

  try {
    const result = await pdfParse(buffer);
    const text = (result?.text || '').trim();
    if (!text) {
      throw new PdfError(
        'PDF contains no extractable text. It may be an image-based scan.',
        'NO_TEXT'
      );
    }
    return text;
  } catch (err) {
    if (err instanceof PdfError) throw err;
    console.error('PDF parsing failed:', err);
    throw new PdfError('Unable to read PDF. The file may be corrupted.', 'PARSING_FAILED');
  }
}
