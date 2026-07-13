/** Runs in the browser — seeds mock client via init script (Playwright serializes only the export). */
export function seedMockBlocksScript(blocks: unknown[]): void {
  window.__E2E_MOCK_BLOCKS__ = blocks as import("../src/types/models").Block[];
}

/** Runs in the browser — overwrites e2e seed (e.g. drag & drop fixtures, reload). */
export function forceSeedMockBlocksScript(blocks: unknown[]): void {
  window.__E2E_MOCK_BLOCKS__ = blocks as import("../src/types/models").Block[];
}

/** Runs in the browser — seeds mock meetings via init script. */
export function seedMockMeetingsScript(meetings: unknown[]): void {
  window.__E2E_MOCK_MEETINGS__ =
    meetings as import("../src/types/models").Meeting[];
}

/** Runs in the browser — reads current mock client state. */
export function readMockBlocksScript(): unknown[] {
  return window.__omnE2e?.getBlocks() ?? [];
}

/** Runs in the browser — reads current mock meeting state. */
export function readMockMeetingsScript(): unknown[] {
  return window.__omnE2e?.getMeetings() ?? [];
}
