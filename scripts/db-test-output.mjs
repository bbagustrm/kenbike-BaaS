// `supabase db query -o json` wraps its rows as { boundary, rows, warning } when it
// detects an AI agent (AI_AGENT / CLAUDECODE) but prints the bare array in a plain
// terminal, so the DB test runner must accept both.

/**
 * Rows from the CLI's JSON stdout, or null when it holds no usable JSON.
 * @param {string} stdout
 * @returns {Array<Record<string, unknown>> | null}
 */
export function parseQueryRows(stdout) {
  const start = stdout.search(/[[{]/);
  if (start === -1) return null;
  let data;
  try {
    data = JSON.parse(stdout.slice(start));
  } catch {
    return null;
  }
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.rows) ? data.rows : null;
}
