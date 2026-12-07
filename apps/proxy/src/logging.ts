/**
 * Basic structured request logging. Writes to stdout (a stable log sink that
 * is captured by CI and orchestrators); stderr is left untouched.
 */
export interface LogEntry {
  method: string;
  path: string;
  status: number;
  durationMs: number;
}

export function logRequest(entry: LogEntry): void {
  console.log(`[proxy] ${entry.method} ${entry.path} -> ${entry.status} (${entry.durationMs}ms)`);
}
