import Database from 'better-sqlite3';
/**
 * Open the Things 3 SQLite database in read-only mode.
 * Throws a descriptive error if the database is not found.
 */
export declare function openThingsDB(): Database.Database;
