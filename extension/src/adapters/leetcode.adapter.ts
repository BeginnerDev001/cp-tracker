import { BaseAdapter } from './base.adapter';
import { ProblemMetadata, SubmissionData } from '../types';

export class LeetCodeAdapter implements BaseAdapter {
  platform = 'LEETCODE';

  getProblemSlug(url: string): string | null {
    const match = url.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i);
    return match ? match[1].toLowerCase() : null;
  }

  extractProblemMetadata(): ProblemMetadata | null {
    const url = window.location.href;
    const slug = this.getProblemSlug(url);
    if (!slug) return null;

    // 1. Parse Title
    let title = '';
    const titleEl = document.querySelector('div.text-title-large, div[data-cy="question-title"], h4');
    if (titleEl && titleEl.textContent) {
      title = titleEl.textContent.replace(/^\d+\.\s*/, '').trim();
    }

    if (!title) {
      const docTitle = document.title;
      if (docTitle && docTitle.toLowerCase().includes('leetcode')) {
        title = docTitle.split(' - ')[0].trim();
      } else {
        title = slug
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
      }
    }

    // 2. Parse Difficulty
    let difficulty = 'MEDIUM';
    const difficultyEl = document.querySelector(
      '.text-difficulty-easy, .text-difficulty-medium, .text-difficulty-hard, ' +
      'div.text-green-s, div.text-yellow-s, div.text-red-s, ' +
      'span.text-green-s, span.text-yellow-s, span.text-red-s'
    );

    if (difficultyEl && difficultyEl.textContent) {
      const text = difficultyEl.textContent.trim().toLowerCase();
      if (text.includes('easy')) difficulty = 'EASY';
      else if (text.includes('medium')) difficulty = 'MEDIUM';
      else if (text.includes('hard')) difficulty = 'HARD';
    } else {
      const pageText = document.body.innerText;
      if (pageText.includes('Easy')) difficulty = 'EASY';
      else if (pageText.includes('Hard')) difficulty = 'HARD';
      else difficulty = 'MEDIUM';
    }

    return {
      platform: this.platform,
      platformProblemId: slug, // Using slug as id for LeetCode since it's unique
      slug,
      title,
      difficulty,
      url: `https://leetcode.com/problems/${slug}/`,
    };
  }

  detectSubmission(): SubmissionData | null {
    // This is a naive implementation, ideally we'd intercept the fetch request or use a MutationObserver
    return null;
  }

  observeSubmissions(onSubmission: (data: SubmissionData) => void): () => void {
    const observer = new MutationObserver((mutations) => {
      // Look for the "Accepted" or "Wrong Answer" text in the UI
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          const addedNodes = Array.from(mutation.addedNodes);
          for (const node of addedNodes) {
            if (node instanceof HTMLElement) {
              // A very basic check, can be refined based on exact DOM structure of submissions
              if (node.innerText?.includes('Accepted') && node.innerText?.includes('Runtime')) {
                const slug = this.getProblemSlug(window.location.href);
                if (slug) {
                  onSubmission({
                    slug,
                    accepted: true,
                    // language extraction logic would go here
                  });
                  return; // prevent multiple triggers for the same DOM change
                }
              } else if (node.innerText?.includes('Wrong Answer') || node.innerText?.includes('Time Limit Exceeded') || node.innerText?.includes('Compile Error')) {
                const slug = this.getProblemSlug(window.location.href);
                if (slug) {
                  onSubmission({
                    slug,
                    accepted: false,
                  });
                  return;
                }
              }
            }
          }
        }
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }
}
