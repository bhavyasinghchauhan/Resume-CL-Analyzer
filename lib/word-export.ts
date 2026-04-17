'use client';

const WORD_HTML_HEAD = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head>
<meta charset="utf-8" />
<meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
<title>Document</title>
<xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml>
<style>
  @page { size: A4; margin: 2cm; }
  body { font-family: "Calibri", "Segoe UI", Arial, sans-serif; font-size: 11pt; color: #111; line-height: 1.4; }
  h1 { font-size: 20pt; margin: 0 0 4pt 0; color: #0f3b8a; letter-spacing: 0.5pt; }
  h2 { font-size: 13pt; margin: 14pt 0 4pt 0; color: #0f3b8a; border-bottom: 1pt solid #0f3b8a; padding-bottom: 2pt; text-transform: uppercase; letter-spacing: 0.5pt; }
  h3 { font-size: 11.5pt; margin: 8pt 0 2pt 0; color: #222; }
  p  { margin: 4pt 0; }
  ul { margin: 4pt 0 8pt 18pt; padding: 0; }
  li { margin: 2pt 0; }
  .meta { color: #555; font-size: 10pt; margin-bottom: 8pt; }
  .contact { margin-bottom: 10pt; }
</style>
</head><body>`;

const WORD_HTML_FOOT = `</body></html>`;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function looksLikeSectionHeader(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length < 2 || trimmed.length > 60) return false;
  if (/^[-*•]/.test(trimmed)) return false;
  const letters = trimmed.replace(/[^A-Za-z]/g, '');
  if (!letters) return false;
  const upperRatio = letters.replace(/[^A-Z]/g, '').length / letters.length;
  if (upperRatio > 0.75) return true;
  const KNOWN = /^(professional\s+summary|summary|profile|objective|experience|professional\s+experience|work\s+experience|education|skills|key\s+skills|technical\s+skills|certifications?|languages?|projects?|publications?|references?|contact(\s+information)?|awards?)$/i;
  return KNOWN.test(trimmed);
}

function resumeTextToHtml(text: string): string {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inList = false;
  let firstHeaderUsed = false;

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  for (let rawLine of lines) {
    const line = rawLine.replace(/\s+$/g, '');
    if (!line.trim()) {
      closeList();
      continue;
    }

    const bulletMatch = line.match(/^\s*[-*•]\s+(.+)/);
    if (bulletMatch) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${escapeHtml(bulletMatch[1])}</li>`);
      continue;
    }

    closeList();

    if (looksLikeSectionHeader(line)) {
      if (!firstHeaderUsed) {
        firstHeaderUsed = true;
      }
      out.push(`<h2>${escapeHtml(line.trim())}</h2>`);
      continue;
    }

    if (!firstHeaderUsed && out.length === 0) {
      out.push(`<h1>${escapeHtml(line.trim())}</h1>`);
      firstHeaderUsed = true;
      continue;
    }

    out.push(`<p>${escapeHtml(line)}</p>`);
  }

  closeList();
  return out.join('\n');
}

function coverLetterTextToHtml(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((para) => `<p>${escapeHtml(para).replace(/\n/g, '<br/>')}</p>`)
    .join('\n');
}

function triggerDownload(filename: string, html: string) {
  const fullHtml = WORD_HTML_HEAD + html + WORD_HTML_FOOT;
  const blob = new Blob(['\ufeff', fullHtml], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadResumeAsWord(text: string, filename = 'improved-resume.doc') {
  const html = resumeTextToHtml(text);
  triggerDownload(filename, html);
}

export function downloadCoverLetterAsWord(text: string, filename = 'cover-letter.doc') {
  const html = coverLetterTextToHtml(text);
  triggerDownload(filename, html);
}

export function downloadPlainTextAsWord(text: string, filename = 'document.doc') {
  const html = `<p>${escapeHtml(text).replace(/\n/g, '<br/>')}</p>`;
  triggerDownload(filename, html);
}
