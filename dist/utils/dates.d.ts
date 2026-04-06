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
/**
 * Decode a Things packed date integer to YYYY-MM-DD string.
 * Returns null if the value is null, undefined, or 0.
 */
export declare function thingsDateToISO(value: number | null | undefined): string | null;
/**
 * Encode a YYYY-MM-DD string to a Things packed date integer.
 */
export declare function isoToThingsDate(iso: string): number;
/**
 * Get today's date as a Things packed date integer.
 */
export declare function todayAsThingsDate(): number;
/**
 * Convert a Cocoa timestamp (seconds since 2001-01-01) to ISO 8601 string.
 */
export declare function cocoaToISO(timestamp: number | null | undefined): string | null;
