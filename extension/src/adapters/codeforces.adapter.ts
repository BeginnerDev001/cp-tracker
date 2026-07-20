import { BaseAdapter } from './base.adapter';
import { ProblemMetadata, SubmissionData } from '../types';

export class CodeforcesAdapter implements BaseAdapter {
  platform = 'CODEFORCES';

  getProblemSlug(url: string): string | null {
    // Match /problemset/problem/{contestId}/{problemIndex}
    const problemsetMatch = url.match(
      /codeforces\.com\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)/i
    );
    if (problemsetMatch) {
      return `${problemsetMatch[1]}-${problemsetMatch[2].toUpperCase()}`;
    }

    // Match /contest/{contestId}/problem/{problemIndex}
    const contestMatch = url.match(
      /codeforces\.com\/contest\/(\d+)\/problem\/([A-Za-z0-9]+)/i
    );
    if (contestMatch) {
      return `${contestMatch[1]}-${contestMatch[2].toUpperCase()}`;
    }

    return null;
  }

  extractProblemMetadata(): ProblemMetadata | null {
    const url = window.location.href;
    const slug = this.getProblemSlug(url);
    if (!slug) return null;

    // --- Title ---
    let title = '';
    const titleEl = document.querySelector('div.problem-statement div.title');
    if (titleEl?.textContent) {
      // Strip leading "A. " / "1234A. " style prefix
      title = titleEl.textContent.replace(/^[A-Za-z0-9]+\.\s*/, '').trim();
    }
    if (!title) {
      title = slug; // fallback
    }

    // --- Difficulty (rating) ---
    // Codeforces renders the rating as a plain numeric string inside .tag-box <a> elements
    let difficulty = 'UNRATED';
    const tagBoxLinks = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('.tag-box a')
    );
    for (const link of tagBoxLinks) {
      const text = link.textContent?.trim() ?? '';
      if (/^\d+$/.test(text)) {
        difficulty = text;
        break;
      }
    }

    // --- Canonical URL ---
    const [contestId, problemIndex] = slug.split('-');
    const canonicalUrl = `https://codeforces.com/problemset/problem/${contestId}/${problemIndex}`;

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

          // Check the node itself and all descendants for verdict classes
          const accepted = node.classList.contains('verdict-accepted') ||
            node.querySelector('.verdict-accepted') !== null;
          const rejected = node.classList.contains('verdict-rejected') ||
            node.querySelector('.verdict-rejected') !== null;

          if (accepted || rejected) {
            const slug = this.getProblemSlug(window.location.href);
            if (slug) {
              onSubmission({ slug, accepted });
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
