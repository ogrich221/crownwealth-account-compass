// Remembers the furthest point reached in this tab's history, so the Forward key knows
// whether there is anywhere to go (the browser itself does not say).
const KEY = "cw_nav_max";
let max = 0;
const listeners = new Set<() => void>();

function store(next: number) {
  if (next === max) return;
  max = next;
  try {
    window.sessionStorage.setItem(KEY, String(next));
  } catch {
    // Storage can be blocked; the value still lives in memory for this page.
  }
  for (const listener of listeners) listener();
}

export function loadHistoryMax(current: number) {
  let saved = 0;
  try {
    saved = Number(window.sessionStorage.getItem(KEY) ?? "0");
  } catch {
    saved = 0;
  }
  store(Math.max(Number.isFinite(saved) ? saved : 0, current));
}

/** A new page visit discards everything ahead of it; moving back and forth keeps it. */
export function recordHistory(index: number, pushed: boolean) {
  store(pushed ? index : Math.max(max, index));
}

export function subscribeHistoryMax(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getHistoryMax() {
  return max;
}
