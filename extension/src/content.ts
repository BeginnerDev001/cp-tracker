import { ProblemMetadata, SubmissionData } from './types';
import { BaseAdapter } from './adapters/base.adapter';
import { LeetCodeAdapter } from './adapters/leetcode.adapter';
import { CodeforcesAdapter } from './adapters/codeforces.adapter';
import { CodeChefAdapter } from './adapters/codechef.adapter';
import { AtCoderAdapter } from './adapters/atcoder.adapter';

let adapter: BaseAdapter | null = null;
let currentSlug: string | null = null;
let urlCheckInterval: number | null = null;
let unregisterSubmissions: (() => void) | null = null;

function initializeAdapter() {
  const hostname = window.location.hostname;
  if (hostname.includes('leetcode.com')) {
    adapter = new LeetCodeAdapter();
  } else if (hostname.includes('codeforces.com')) {
    adapter = new CodeforcesAdapter();
  } else if (hostname.includes('codechef.com')) {
    adapter = new CodeChefAdapter();
  } else if (hostname.includes('atcoder.jp')) {
    adapter = new AtCoderAdapter();
  }
}

function notifyStartSession(metadata: ProblemMetadata) {
  chrome.runtime.sendMessage({
    type: 'PROBLEM_DETECTED',
    payload: metadata,
  }, (response) => {
    if (chrome.runtime.lastError) {
      console.warn('[Tracker] Start message failed:', chrome.runtime.lastError.message);
    } else {
      console.log('[Tracker] Session start acknowledged:', response);
    }
  });
}

function notifyEndSession(slug: string) {
  chrome.runtime.sendMessage({
    type: 'PROBLEM_UNLOADED',
    payload: { slug },
  }, (response) => {
    if (chrome.runtime.lastError) {
      console.warn('[Tracker] End message failed:', chrome.runtime.lastError.message);
    } else {
      console.log('[Tracker] Session end acknowledged:', response);
    }
  });
}

function notifySubmission(data: SubmissionData) {
  chrome.runtime.sendMessage({
    type: 'SUBMISSION_DETECTED',
    payload: data,
  }, (response) => {
    if (chrome.runtime.lastError) {
      console.warn('[Tracker] Submission message failed:', chrome.runtime.lastError.message);
    } else {
      console.log('[Tracker] Submission acknowledged:', response);
    }
  });
}

function checkPageState() {
  if (!adapter) return;

  const url = window.location.href;
  const slug = adapter.getProblemSlug(url);

  if (slug) {
    if (slug !== currentSlug) {
      if (currentSlug) {
        console.log(`[Tracker] Transitioning away from problem: ${currentSlug}`);
        notifyEndSession(currentSlug);
      }

      currentSlug = slug;
      console.log(`[Tracker] Entered problem page: ${slug}`);

      setTimeout(() => {
        const metadata = adapter!.extractProblemMetadata();
        if (metadata) {
          console.log('[Tracker] Extracted metadata:', metadata);
          notifyStartSession(metadata);
        } else {
          console.error('[Tracker] Failed to extract metadata for slug:', slug);
        }
      }, 1500);
    }
  } else {
    if (currentSlug) {
      console.log(`[Tracker] Left problem pages. Finalizing session for: ${currentSlug}`);
      notifyEndSession(currentSlug);
      currentSlug = null;
    }
  }
}

function init() {
  console.log('[Tracker] Injecting page monitor content script...');
  
  initializeAdapter();
  if (!adapter) {
    console.log('[Tracker] No adapter found for this hostname. Exiting.');
    return;
  }

  checkPageState();
  urlCheckInterval = window.setInterval(checkPageState, 1500);

  // Setup submission observation
  unregisterSubmissions = adapter.observeSubmissions((data) => {
    console.log('[Tracker] Detected submission:', data);
    notifySubmission(data);
  });

  window.addEventListener('beforeunload', () => {
    if (currentSlug) {
      notifyEndSession(currentSlug);
    }
    if (unregisterSubmissions) {
      unregisterSubmissions();
    }
  });
}

init();
