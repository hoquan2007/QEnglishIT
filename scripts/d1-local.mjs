// In-memory D1 stand-in for tests: SQLite with the real migrations applied.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const migrationsDir = join(import.meta.dirname, '../d1/migrations');

export function memoryDatabase() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON');
  for (const file of readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort()) sqlite.exec(readFileSync(join(migrationsDir, file), 'utf8'));
  return {
    sqlite,
    /** Same contract, and the same limits, as D1. */
    async all(sql, params) {
      if (params.length > 100) throw new Error('too many SQL variables');
      if (sql.length > 100_000) throw new Error('statement too long');
      return sqlite.prepare(sql).all(...params).map(row => ({ ...row }));
    },
  };
}
