// ============================================================
// WHY THIS FILE EXISTS — CHROME EXTENSION AMBIENT TYPE SHIM
//
// The dashboard is a normal web app and does not depend on
// @types/chrome. However, useAuth.tsx writes to chrome.storage.local
// to sync the JWT to the extension when running inside a Chromium
// browser that has the extension installed.
//
// This minimal declaration gives the TypeScript compiler just enough
// type information to compile that call without error, without pulling
// in the entire @types/chrome package.
// ============================================================

declare namespace chrome {
  namespace storage {
    interface StorageArea {
      set(items: Record<string, unknown>): Promise<void>;
      remove(keys: string | string[]): Promise<void>;
    }
    const local: StorageArea;
  }
}
