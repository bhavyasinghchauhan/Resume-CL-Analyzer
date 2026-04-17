import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Resume ATS Analyzer',
  description:
    'Local AI-powered resume ATS analyzer with scoring, rewriting, and cover letter generation via Ollama.',
  robots: { index: false, follow: false }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen">
          <header className="border-b border-slate-200 bg-white">
            <div className="container-narrow flex items-center justify-between py-4">
              <a href="/" className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </span>
                <div>
                  <h1 className="text-base font-semibold text-slate-900">Resume ATS Analyzer</h1>
                  <p className="text-xs text-slate-500">Powered by local Ollama — runs on your machine</p>
                </div>
              </a>
              <span className="hidden rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700 md:inline-block">
                100% Local · No data leaves your computer
              </span>
            </div>
          </header>
          <main>{children}</main>
          <footer className="mt-12 border-t border-slate-200 bg-white">
            <div className="container-narrow py-6 text-center text-xs text-slate-500">
              Built with Next.js + Ollama DeepSeek-R1. All processing happens locally.
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
