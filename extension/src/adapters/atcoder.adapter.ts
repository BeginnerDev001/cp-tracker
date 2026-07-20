import { BaseAdapter } from './base.adapter';
import { ProblemMetadata, SubmissionData } from '../types';

export class AtCoderAdapter implements BaseAdapter {
  platform = 'ATCODER';

  getProblemSlug(url: string): string | null {
    // Match /contests/{contest}/tasks/{task}
    const match = url.match(
      /atcoder\.jp\/contests\/([A-Za-z0-9_-]+)\/tasks\/([A-Za-z0-9_-]+)/i
    );
    if (match) {
      return `${match[1].toLowerCase()}_${match[2].toLowerCase()}`;
    }
    return null;
  }

  extractProblemMetadata(): ProblemMetadata | null {
    const url = window.location.href;
    const slug = this.getProblemSlug(url);
    if (!slug) return null;

    // --- Title ---
    // AtCoder renders the problem title inside <span class="h2"> within #main-container,
    // or as the first <h2> in the container.
    let title = '';
    const spanH2 = document.querySelector<HTMLElement>(
      '#main-container span.h2'
    );
    if (spanH2?.textContent) {
      title = spanH2.textContent.trim();
    }
    if (!title) {
      const h2 = document.querySelector<HTMLElement>('#main-container h2');
      if (h2?.textContent) {
        title = h2.textContent.trim();
      }
    }
    if (!title) {
      title = slug;
    }

    // --- Difficulty ---
    // AtCoder does not show difficulty natively on problem pages.
    const difficulty = 'UNRATED';

    // --- Canonical URL ---
    const [contest, ...taskParts] = slug.split('_');
    const task = taskParts.join('_');
    const canonicalUrl = `https://atcoder.jp/contests/${contest}/tasks/${task}`;

    return {
      platform: this.platform,
      platformProblemId: slug,
      slug,
      title,
      difficulty,
      url: canonicalUrl,
    };
  }

  detectSubmission(): SubmissionData | null {
    return null;
  }

  observeSubmissions(onSubmission: (data: SubmissionData) => void): () => void {
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type !== 'childList') continue;
        for (const node of Array.from(mutation.addedNodes)) {
          if (!(node instanceof HTMLElement)) continue;

          // AtCoder uses Bootstrap's .label-success class for AC verdicts
          const hasAC =
            node.classList.contains('label-success') ||
            node.querySelector('.label-success') !== null;

          if (hasAC) {
            const slug = this.getProblemSlug(window.location.href);
            if (slug) {
              onSubmission({ slug, accepted: true });
              return; // prevent duplicate fires for a single DOM batch
            }
          }
        }
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }
}
