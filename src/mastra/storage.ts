import { MastraCompositeStore } from '@mastra/core/storage';
import { DuckDBStore } from '@mastra/duckdb';
import { LibSQLStore } from '@mastra/libsql';

/**
 * The project's storage, in its own module so that scripts can use it without importing the whole
 * Mastra instance and every workflow with it.
 * Suspended runs waiting for review are stored here, so they survive a server restart.
 */
export const storage = new MastraCompositeStore({
  id: 'composite-storage',
  default: new LibSQLStore({
    id: 'mastra-storage',
    url: process.env.TURSO_DATABASE_URL || 'file:./mastra.db',
    authToken: process.env.TURSO_AUTH_TOKEN || undefined,
  }),
  domains: {
    observability: await new DuckDBStore().getStore('observability'),
  },
});
