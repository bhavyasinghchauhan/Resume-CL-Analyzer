import { NextRequest, NextResponse } from 'next/server';
import { extractPdfText, MAX_PDF_BYTES, PdfError } from '@/lib/pdf-parser';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json(
        { error: 'Expected multipart/form-data with a "file" field.', code: 'BAD_REQUEST' },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'No file provided.', code: 'NO_FILE' },
        { status: 400 }
      );
    }

    if (file.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: 'PDF exceeds the 5MB size limit.', code: 'FILE_TOO_LARGE' },
        { status: 413 }
      );
    }

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Please upload a PDF file.', code: 'INVALID_TYPE' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const text = await extractPdfText(buffer);

    return NextResponse.json({ text });
  } catch (err) {
    if (err instanceof PdfError) {
      const status =
        err.code === 'FILE_TOO_LARGE' ? 413 : err.code === 'NO_TEXT' ? 422 : 400;
      return NextResponse.json({ error: err.message, code: err.code }, { status });
    }
    const message = err instanceof Error ? err.message : 'Failed to parse PDF';
    return NextResponse.json({ error: message, code: 'UNKNOWN' }, { status: 500 });
  }
}
