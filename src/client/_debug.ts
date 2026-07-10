// #region agent log
// Debug helper — console-only (visual overlay disabled)

export function dbg(_hypothesisId: string, location: string, message: string, data?: unknown) {
  const line = `[${_hypothesisId}] ${location} ${message}${data != null ? ' ' + safeStringify(data) : ''}`;
  console.log('[dbg]', line);
}

function safeStringify(v: unknown): string {
  try {
    return JSON.stringify(v, (_k, val) => (val instanceof Error ? { name: val.name, message: val.message, stack: val.stack } : val));
  } catch {
    return String(v);
  }
}
// #endregion
