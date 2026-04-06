/**
 * Things 3 date encoding/decoding.
 *
 * Things stores startDate and deadline as packed integers:
 *   value = (year << 16) | (month << 12) | (day << 7)
 *
 * The lower 7 bits are unused (always 0 for date-only values).
 *
 * creationDate and userModificationDate use Cocoa epoch
 * (seconds since 2001-01-01 00:00:00 UTC).
 */

const COCOA_EPOCH_OFFSET = 978307200; // seconds between Unix epoch and 2001-01-01

/**
 * Decode a Things packed date integer to YYYY-MM-DD string.
 * Returns null if the value is null, undefined, or 0.
 */
export function thingsDateToISO(value: number | null | undefined): string | null {
  if (!value) return null;
  const year = value >> 16;
  const month = (value >> 12) & 0xF;
  const day = (value >> 7) & 0x1F;
  if (year < 2000 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Encode a YYYY-MM-DD string to a Things packed date integer.
 */
export function isoToThingsDate(iso: string): number {
  const [yearStr, monthStr, dayStr] = iso.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const day = parseInt(dayStr, 10);
  return (year << 16) | (month << 12) | (day << 7);
}

/**
 * Get today's date as a Things packed date integer.
 */
export function todayAsThingsDate(): number {
  const now = new Date();
  return (now.getFullYear() << 16) | ((now.getMonth() + 1) << 12) | (now.getDate() << 7);
}

/**
 * Convert a Cocoa timestamp (seconds since 2001-01-01) to ISO 8601 string.
 */
export function cocoaToISO(timestamp: number | null | undefined): string | null {
  if (!timestamp) return null;
  return new Date((timestamp + COCOA_EPOCH_OFFSET) * 1000).toISOString();
}
