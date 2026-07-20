import { BaseAdapter } from './base.adapter';
import { ProblemMetadata, SubmissionData } from '../types';

type CodeChefDifficulty = 'EASY' | 'MEDIUM' | 'HARD';

const DIFFICULTY_MAP: Record<string, CodeChefDifficulty> = {
  school:    'EASY',
  easy:      'EASY',
  medium:    'MEDIUM',
  hard:      'HARD',
  challenge: 'HARD',
};

export class CodeChefAdapter implements BaseAdapter {
  platform = 'CODECHEF';

  getProblemSlug(url: string): string | null {
    // Match /problems/{SLUG}
    const directMatch = url.match(/codechef\.com\/problems\/([A-Za-z0-9_]+)/i);
    if (directMatch) {
      return directMatch[1].toUpperCase();
    }

    // Match /{CONTEST}/problems/{SLUG}
    const contestMatch = url.match(
      /codechef\.com\/[A-Za-z0-9_]+\/problems\/([A-Za-z0-9_]+)/i
    );
    if (contestMatch) {
      return contestMatch[1].toUpperCase();
    }

    return null;
  }

  extractProblemMetadata(): ProblemMetadata | null {
    const url = window.location.href;
    const slug = this.getProblemSlug(url);
    if (!slug) return null;

    // --- Title ---
    let title = '';
    const titleEl =
      document.querySelector<HTMLElement>('h1.problem-title') ??
      document.querySelector<HTMLElement>('h1');
    if (titleEl?.textContent) {
      title = titleEl.textContent.trim();
    }
    if (!title) {
      title = slug;
    }

    // --- Difficulty ---
    let difficulty: string = 'MEDIUM';

    // CodeChef places a "Difficulty" label followed by the tier text somewhere in the page.
    // Strategy: walk all text nodes looking for a node whose text matches a known tier label
    // that is near a sibling/parent containing the word "Difficulty".
    const allElements = Array.from(
      document.querySelectorAll<HTMLElement>('*')
    );
    for (const el of allElements) {
      const text = (el.textContent ?? '').trim().toLowerCase();
      // Match elements that contain ONLY a difficulty label (to avoid large container nodes)
      if (text in DIFFICULTY_MAP && el.children.length === 0) {
        difficulty = DIFFICULTY_MAP[text];
        break;
      }
    }

    const canonicalUrl = `https://www.codechef.com/problems/${slug}`;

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

          // Check if the added node (or its subtree) contains an "Accepted" verdict
          const hasAccepted =
            node.textContent?.includes('Accepted') ?? false;

          if (hasAccepted) {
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
