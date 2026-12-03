/**
 * Returns current date/time in DD-MM-YYYY HH:mm format
 */
export function getNowFormatted(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${dd}-${mm}-${yyyy} ${hh}:${min}`;
}

/**
 * Returns today's date in YYYY-MM-DD format
 */
export function getTodayISO(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Parses DD-MM-YYYY HH:mm into a Date object, or null if invalid
 */
export function parseDDMMYYYYHHmm(str: string): Date | null {
  if (!str) return null;
  const match = str.trim().match(/^(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2})$/);
  if (!match) return null;
  const [, dd, mm, yyyy, hh, min] = match;
  const d = new Date(
    Number(yyyy),
    Number(mm) - 1,
    Number(dd),
    Number(hh),
    Number(min),
    0,
    0
  );
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Calculates human-readable duration between Start and Resolve Date/Time (DD-MM-YYYY HH:mm)
 */
export function calculateDuration(startStr: string, resolveStr: string): string {
  const start = parseDDMMYYYYHHmm(startStr);
  const resolve = parseDDMMYYYYHHmm(resolveStr);
  if (!start || !resolve) return '—';
  const diffMs = resolve.getTime() - start.getTime();
  if (diffMs < 0) return 'Invalid (Resolve < Start)';
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  return parts.join(' ');
}

/**
 * Compares two DD-MM-YYYY HH:mm strings for sorting
 */
export function compareTimestamps(a: string, b: string): number {
  const da = parseDDMMYYYYHHmm(a);
  const db = parseDDMMYYYYHHmm(b);
  if (!da && !db) return 0;
  if (!da) return 1;
  if (!db) return -1;
  return da.getTime() - db.getTime();
}

/**
 * Extracts short severity code e.g. "P1" from "P1 (Critical)"
 */
export function getShortSeverity(severity: string): string {
  const match = severity.match(/^(P[1-4])/i);
  return match ? match[1].toUpperCase() : severity;
}
