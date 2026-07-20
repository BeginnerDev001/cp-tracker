import { ProblemMetadata, SubmissionData } from '../types';

export interface BaseAdapter {
  platform: string;
  getProblemSlug(url: string): string | null;
  extractProblemMetadata(): ProblemMetadata | null;
  detectSubmission(): SubmissionData | null;
  // A setup function that runs on page load and can attach DOM observers
  // returns an unregister function
  observeSubmissions(onSubmission: (data: SubmissionData) => void): () => void;
}
