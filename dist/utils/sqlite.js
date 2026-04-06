import Database from 'better-sqlite3';
import { homedir } from 'os';
import { existsSync } from 'fs';
const THINGS_DB_PATH = '~/Library/Group Containers/JLMPQHK86H.com.culturedcode.ThingsMac/ThingsData-1YQ4E/Things Database.thingsdatabase/main.sqlite';
/**
 * Open the Things 3 SQLite database in read-only mode.
 * Throws a descriptive error if the database is not found.
 */
export function openThingsDB() {
    const resolved = THINGS_DB_PATH.replace('~', homedir());
    if (!existsSync(resolved)) {
        throw new Error(`Things database not found at ${resolved}. ` +
            'Is Things 3 installed? The database path may differ on your system.');
    }
    return new Database(resolved, { readonly: true, fileMustExist: true });
}
//# sourceMappingURL=sqlite.js.map