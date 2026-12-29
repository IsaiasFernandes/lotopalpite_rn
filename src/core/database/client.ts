import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import migrations from '../../../drizzle/migrations';
import * as schema from './schema';

export const DATABASE_NAME = 'lotopalpite.db';

export type AppDatabase = ExpoSQLiteDatabase<typeof schema> & {
  $client: SQLiteDatabase;
};

let sqliteInstance: SQLiteDatabase | null = null;
let dbInstance: AppDatabase | null = null;
let migrationPromise: Promise<void> | null = null;

export function getSqliteClient(): SQLiteDatabase {
  if (!sqliteInstance) {
    sqliteInstance = openDatabaseSync(DATABASE_NAME);
    try {
      sqliteInstance.execSync('PRAGMA journal_mode = WAL;');
    } catch {
      // Alguns ambientes (ex.: web/mock) podem não suportar WAL.
    }
  }
  return sqliteInstance;
}

export function getDb(): AppDatabase {
  if (!dbInstance) {
    dbInstance = drizzle(getSqliteClient(), { schema });
  }
  return dbInstance;
}

export function migrarBanco(db: AppDatabase = getDb()): Promise<void> {
  if (db === dbInstance && migrationPromise) {
    return migrationPromise;
  }
  const promise = migrate(db, migrations).catch((error) => {
    if (db === dbInstance) {
      migrationPromise = null;
    }
    throw error;
  });
  if (db === dbInstance) {
    migrationPromise = promise;
  }
  return promise;
}

export { migrations };
