import { withDatabase } from "../../database/database.js";

const now = () => new Date().toISOString();

export async function getAppSetting(key, fallback = null) {
  return withDatabase(async (database) => {
    const row = await database.getFirstAsync(
      "SELECT value FROM app_settings WHERE key = ?",
      key,
    );
    if (!row) return fallback;
    try {
      return JSON.parse(row.value);
    } catch {
      return fallback;
    }
  });
}

export async function setAppSetting(key, value) {
  const serialized = JSON.stringify(value);
  await withDatabase(async (database) => {
    await database.runAsync(
      `INSERT INTO app_settings (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         value = excluded.value,
         updated_at = excluded.updated_at`,
      key,
      serialized,
      now(),
    );
  });
}
