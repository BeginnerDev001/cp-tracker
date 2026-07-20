"use strict";
(() => {
  // src/adapters/leetcode.adapter.ts
  var LeetCodeAdapter = class {
    platform = "LEETCODE";
    getProblemSlug(url) {
      const match = url.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i);
      return match ? match[1].toLowerCase() : null;
    }
    extractProblemMetadata() {
      const url = window.location.href;
      const slug = this.getProblemSlug(url);
      if (!slug) return null;
      let title = "";
      const titleEl = document.querySelector('div.text-title-large, div[data-cy="question-title"], h4');
      if (titleEl && titleEl.textContent) {
        title = titleEl.textContent.replace(/^\d+\.\s*/, "").trim();
      }
      if (!title) {
        const docTitle = document.title;
        if (docTitle && docTitle.toLowerCase().includes("leetcode")) {
          title = docTitle.split(" - ")[0].trim();
        } else {
          title = slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
        }
      }
      let difficulty = "MEDIUM";
      const difficultyEl = document.querySelector(
        ".text-difficulty-easy, .text-difficulty-medium, .text-difficulty-hard, div.text-green-s, div.text-yellow-s, div.text-red-s, span.text-green-s, span.text-yellow-s, span.text-red-s"
      );
      if (difficultyEl && difficultyEl.textContent) {
        const text = difficultyEl.textContent.trim().toLowerCase();
        if (text.includes("easy")) difficulty = "EASY";
        else if (text.includes("medium")) difficulty = "MEDIUM";
        else if (text.includes("hard")) difficulty = "HARD";
      } else {
        const pageText = document.body.innerText;
        if (pageText.includes("Easy")) difficulty = "EASY";
        else if (pageText.includes("Hard")) difficulty = "HARD";
        else difficulty = "MEDIUM";
      }
      return {
        platform: this.platform,
        platformProblemId: slug,
        // Using slug as id for LeetCode since it's unique
        slug,
        title,
        difficulty,
        url: `https://leetcode.com/problems/${slug}/`
      };
    }
    detectSubmission() {
      return null;
    }
    observeSubmissions(onSubmission) {
      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type === "childList") {
            const addedNodes = Array.from(mutation.addedNodes);
            for (const node of addedNodes) {
              if (node instanceof HTMLElement) {
                if (node.innerText?.includes("Accepted") && node.innerText?.includes("Runtime")) {
                  const slug = this.getProblemSlug(window.location.href);
                  if (slug) {
                    onSubmission({
                      slug,
                      accepted: true
                      // language extraction logic would go here
                    });
                    return;
                  }
                } else if (node.innerText?.includes("Wrong Answer") || node.innerText?.includes("Time Limit Exceeded") || node.innerText?.includes("Compile Error")) {
                  const slug = this.getProblemSlug(window.location.href);
                  if (slug) {
                    onSubmission({
                      slug,
                      accepted: false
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
  };

  // src/adapters/codeforces.adapter.ts
  var CodeforcesAdapter = class {
    platform = "CODEFORCES";
    getProblemSlug(url) {
      const problemsetMatch = url.match(
        /codeforces\.com\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)/i
      );
      if (problemsetMatch) {
        return `${problemsetMatch[1]}-${problemsetMatch[2].toUpperCase()}`;
      }
      const contestMatch = url.match(
        /codeforces\.com\/contest\/(\d+)\/problem\/([A-Za-z0-9]+)/i
      );
      if (contestMatch) {
        return `${contestMatch[1]}-${contestMatch[2].toUpperCase()}`;
      }
      return null;
    }
    extractProblemMetadata() {
      const url = window.location.href;
      const slug = this.getProblemSlug(url);
      if (!slug) return null;
      let title = "";
      const titleEl = document.querySelector("div.problem-statement div.title");
      if (titleEl?.textContent) {
        title = titleEl.textContent.replace(/^[A-Za-z0-9]+\.\s*/, "").trim();
      }
      if (!title) {
        title = slug;
      }
      let difficulty = "UNRATED";
      const tagBoxLinks = Array.from(
        document.querySelectorAll(".tag-box a")
      );
      for (const link of tagBoxLinks) {
        const text = link.textContent?.trim() ?? "";
        if (/^\d+$/.test(text)) {
          difficulty = text;
          break;
        }
      }
      const [contestId, problemIndex] = slug.split("-");
      const canonicalUrl = `https://codeforces.com/problemset/problem/${contestId}/${problemIndex}`;
      return {
        platform: this.platform,
        platformProblemId: slug,
        slug,
        title,
        difficulty,
        url: canonicalUrl
      };
    }
    detectSubmission() {
      return null;
    }
    observeSubmissions(onSubmission) {
      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type !== "childList") continue;
          for (const node of Array.from(mutation.addedNodes)) {
            if (!(node instanceof HTMLElement)) continue;
            const accepted = node.classList.contains("verdict-accepted") || node.querySelector(".verdict-accepted") !== null;
            const rejected = node.classList.contains("verdict-rejected") || node.querySelector(".verdict-rejected") !== null;
            if (accepted || rejected) {
              const slug = this.getProblemSlug(window.location.href);
              if (slug) {
                onSubmission({ slug, accepted });
                return;
              }
            }
          }
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
      return () => observer.disconnect();
    }
  };

  // src/adapters/codechef.adapter.ts
  var DIFFICULTY_MAP = {
    school: "EASY",
    easy: "EASY",
    medium: "MEDIUM",
    hard: "HARD",
    challenge: "HARD"
  };
  var CodeChefAdapter = class {
    platform = "CODECHEF";
    getProblemSlug(url) {
      const directMatch = url.match(/codechef\.com\/problems\/([A-Za-z0-9_]+)/i);
      if (directMatch) {
        return directMatch[1].toUpperCase();
      }
      const contestMatch = url.match(
        /codechef\.com\/[A-Za-z0-9_]+\/problems\/([A-Za-z0-9_]+)/i
      );
      if (contestMatch) {
        return contestMatch[1].toUpperCase();
      }
      return null;
    }
    extractProblemMetadata() {
      const url = window.location.href;
      const slug = this.getProblemSlug(url);
      if (!slug) return null;
      let title = "";
      const titleEl = document.querySelector("h1.problem-title") ?? document.querySelector("h1");
      if (titleEl?.textContent) {
        title = titleEl.textContent.trim();
      }
      if (!title) {
        title = slug;
      }
      let difficulty = "MEDIUM";
      const allElements = Array.from(
        document.querySelectorAll("*")
      );
      for (const el of allElements) {
        const text = (el.textContent ?? "").trim().toLowerCase();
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
        url: canonicalUrl
      };
    }
    detectSubmission() {
      return null;
    }
    observeSubmissions(onSubmission) {
      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type !== "childList") continue;
          for (const node of Array.from(mutation.addedNodes)) {
            if (!(node instanceof HTMLElement)) continue;
            const hasAccepted = node.textContent?.includes("Accepted") ?? false;
            if (hasAccepted) {
              const slug = this.getProblemSlug(window.location.href);
              if (slug) {
                onSubmission({ slug, accepted: true });
                return;
              }
            }
          }
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
      return () => observer.disconnect();
    }
  };

  // src/adapters/atcoder.adapter.ts
  var AtCoderAdapter = class {
    platform = "ATCODER";
    getProblemSlug(url) {
      const match = url.match(
        /atcoder\.jp\/contests\/([A-Za-z0-9_-]+)\/tasks\/([A-Za-z0-9_-]+)/i
      );
      if (match) {
        return `${match[1].toLowerCase()}_${match[2].toLowerCase()}`;
      }
      return null;
    }
    extractProblemMetadata() {
      const url = window.location.href;
      const slug = this.getProblemSlug(url);
      if (!slug) return null;
      let title = "";
      const spanH2 = document.querySelector(
        "#main-container span.h2"
      );
      if (spanH2?.textContent) {
        title = spanH2.textContent.trim();
      }
      if (!title) {
        const h2 = document.querySelector("#main-container h2");
        if (h2?.textContent) {
          title = h2.textContent.trim();
        }
      }
      if (!title) {
        title = slug;
      }
      const difficulty = "UNRATED";
      const [contest, ...taskParts] = slug.split("_");
      const task = taskParts.join("_");
      const canonicalUrl = `https://atcoder.jp/contests/${contest}/tasks/${task}`;
      return {
        platform: this.platform,
        platformProblemId: slug,
        slug,
        title,
        difficulty,
        url: canonicalUrl
      };
    }
    detectSubmission() {
      return null;
    }
    observeSubmissions(onSubmission) {
      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type !== "childList") continue;
          for (const node of Array.from(mutation.addedNodes)) {
            if (!(node instanceof HTMLElement)) continue;
            const hasAC = node.classList.contains("label-success") || node.querySelector(".label-success") !== null;
            if (hasAC) {
              const slug = this.getProblemSlug(window.location.href);
              if (slug) {
                onSubmission({ slug, accepted: true });
                return;
              }
            }
          }
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
      return () => observer.disconnect();
    }
  };

  // src/content.ts
  var adapter = null;
  var currentSlug = null;
  var urlCheckInterval = null;
  var unregisterSubmissions = null;
  function initializeAdapter() {
    const hostname = window.location.hostname;
    if (hostname.includes("leetcode.com")) {
      adapter = new LeetCodeAdapter();
    } else if (hostname.includes("codeforces.com")) {
      adapter = new CodeforcesAdapter();
    } else if (hostname.includes("codechef.com")) {
      adapter = new CodeChefAdapter();
    } else if (hostname.includes("atcoder.jp")) {
      adapter = new AtCoderAdapter();
    }
  }
  function notifyStartSession(metadata) {
    chrome.runtime.sendMessage({
      type: "PROBLEM_DETECTED",
      payload: metadata
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.warn("[Tracker] Start message failed:", chrome.runtime.lastError.message);
      } else {
        console.log("[Tracker] Session start acknowledged:", response);
      }
    });
  }
  function notifyEndSession(slug) {
    chrome.runtime.sendMessage({
      type: "PROBLEM_UNLOADED",
      payload: { slug }
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.warn("[Tracker] End message failed:", chrome.runtime.lastError.message);
      } else {
        console.log("[Tracker] Session end acknowledged:", response);
      }
    });
  }
  function notifySubmission(data) {
    chrome.runtime.sendMessage({
      type: "SUBMISSION_DETECTED",
      payload: data
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.warn("[Tracker] Submission message failed:", chrome.runtime.lastError.message);
      } else {
        console.log("[Tracker] Submission acknowledged:", response);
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
          const metadata = adapter.extractProblemMetadata();
          if (metadata) {
            console.log("[Tracker] Extracted metadata:", metadata);
            notifyStartSession(metadata);
          } else {
            console.error("[Tracker] Failed to extract metadata for slug:", slug);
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
    console.log("[Tracker] Injecting page monitor content script...");
    initializeAdapter();
    if (!adapter) {
      console.log("[Tracker] No adapter found for this hostname. Exiting.");
      return;
    }
    checkPageState();
    urlCheckInterval = window.setInterval(checkPageState, 1500);
    unregisterSubmissions = adapter.observeSubmissions((data) => {
      console.log("[Tracker] Detected submission:", data);
      notifySubmission(data);
    });
    window.addEventListener("beforeunload", () => {
      if (currentSlug) {
        notifyEndSession(currentSlug);
      }
      if (unregisterSubmissions) {
        unregisterSubmissions();
      }
    });
  }
  init();
})();
//# sourceMappingURL=content.js.map
