/**
 * Loads the markdown files in `context/` into the context store and prints what changed.
 * The store is `CONTEXT_DB_URL`, else `TURSO_DATABASE_URL`, else the local file `context.db`.
 */
import { syncReport } from '../src/mastra/context/index.ts';

console.log(JSON.stringify(syncReport, null, 2));
