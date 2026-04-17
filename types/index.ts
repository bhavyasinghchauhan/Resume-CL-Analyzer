export interface AnalysisBreakdown {
  grammar: number;
  keywords: number;
  skills: number;
  experience: number;
  format: number;
}

export interface AnalysisResult {
  score: number;
  breakdown: AnalysisBreakdown;
  summary: string;
  job_fit: string;
  format_assessment: string;
  missing_keywords: string[];
  weak_points: string[];
  improvements: string[];
  format_issues: string[];
  must_do_changes: string[];
}

export type HighlightChangeType = 'added' | 'modified' | 'removed' | 'reordered';

export interface HighlightedChange {
  section: string;
  type: HighlightChangeType;
  original: string;
  updated: string;
  reason: string;
}

export interface RewriteResult {
  improved_resume: string;
  changes_made: string[];
  highlighted_changes: HighlightedChange[];
}

export interface CoverLetterResult {
  cover_letter: string;
}

export interface CompareChange {
  original: string;
  updated: string;
  reason: string;
}

export interface CompareResult {
  changes: CompareChange[];
}

export interface GenerationChoices {
  rewrite: boolean;
  coverLetter: boolean;
}

export interface FullResults {
  analysis: AnalysisResult;
  rewrite?: RewriteResult;
  coverLetter?: CoverLetterResult;
  comparison?: CompareResult;
  resumeText: string;
  jobDescription: string;
  choices: GenerationChoices;
}

export interface OllamaRequest {
  resume_text: string;
  job_description: string;
}

export interface OllamaError {
  error: string;
  code?: string;
}

export type ProgressStep =
  | 'idle'
  | 'parsing'
  | 'analyzing'
  | 'awaiting-choice'
  | 'rewriting'
  | 'cover-letter'
  | 'comparing'
  | 'done'
  | 'error';
