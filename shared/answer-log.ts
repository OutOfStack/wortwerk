// The answer log: one entry per graded answer, appended as it happens and never edited.
// Entries older than LOG_DAYS are dropped, and the newest LOG_LIMIT are kept. Each entry has a
// random ID, so appending or merging the same entry twice has no effect.
// Entry: [id, minute (whole minutes since 1970), kind, item, correct (1 or 0), detail]
//  w  vocabulary ladder answer   item: word ID   detail: correct answers before it (a right answer at 5 learns the word)
//  c  spaced check               item: word ID   detail: whole days since the word's last review
//  g  grammar assessment         item: rule ID   detail: grammarNumber or 0 for older records
//  r  grammar review             item: rule ID   detail: as above
//  s  grammar self-correction    item: rule ID   detail: as above (a second try; it never counts)
//  u  unit exercise              item: unit ID   detail: 0
//  d  dictation                  item: 0         detail: 0
//  x  extra practice             item: exercise ID, read:<listening ID>, 'match', 'order', 'retry'
//                                recall or challenge ID, legacy lesson ID / 'cafe-reading'   detail: 0
// The log starts with this version: no entries exist for answers given before it.
export const LOG_DAYS = 60;
export const LOG_LIMIT = 3000;
export const LOG_KINDS = ['w', 'c', 'g', 'r', 's', 'u', 'd', 'x'] as const;
export type LogKind = typeof LOG_KINDS[number];
export type LogEntry = [id: string, minute: number, kind: LogKind, item: number | string, correct: 0 | 1, detail: number];
export const LOG_ID = /^[0-9a-z]{8}$/;

export function logId(random = Math.random) {
  let id = '';
  while (id.length < 8) id += Math.floor(random() * 36).toString(36);
  return id;
}

export function logEntry(at: number, kind: LogKind, item: number | string, correct: boolean, detail = 0, id = logId()): LogEntry {
  return [id, Math.floor(at / 60_000), kind, item, correct ? 1 : 0, detail];
}

function trim(entries: readonly LogEntry[], now: number) {
  const oldest = Math.floor(now / 60_000) - LOG_DAYS * 1440;
  return entries.filter(entry => entry[1] >= oldest).slice(-LOG_LIMIT);
}

export function appendLog(log: readonly LogEntry[] | undefined, entry: LogEntry, now = entry[1] * 60_000) {
  const entries = log || [];
  return trim(entries.some(existing => existing[0] === entry[0]) ? entries : [...entries, entry], now);
}

// Union by ID in time order, for when two copies of the same account's answers meet.
export function mergeLogs(a: readonly LogEntry[] = [], b: readonly LogEntry[] = [], now = Date.now()) {
  const byId = new Map([...a, ...b].map(entry => [entry[0], entry]));
  // Keep attempts in source order within a minute. Random IDs cannot order a miss and its correction.
  return trim([...byId.values()].sort((x, y) => x[1] - y[1]), now);
}

// Entries between two times (inclusive start, exclusive end), optionally of some kinds.
export function entriesBetween(log: readonly LogEntry[] | undefined, from: number, to: number, kinds?: readonly LogKind[]) {
  const start = Math.floor(from / 60_000), end = Math.floor(to / 60_000);
  return (log || []).filter(entry => entry[1] >= start && entry[1] < end && (!kinds || kinds.includes(entry[2])));
}

export const tally = (entries: readonly LogEntry[]) => ({ correct: entries.filter(entry => entry[4]).length, answered: entries.length });
