import { copyFileSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, isAbsolute, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { AgentConfig } from "../types.js";
import { AppError } from "./errors.js";

type AgentConfigRow = {
  address: string;
  provider: AgentConfig["provider"];
  model: string;
  api_key: string;
  base_url: string | null;
  custom_prompt: string | null;
  custom_framework: string | null;
  strategy_json: string | null;
  updated_at: number;
};

const serviceDir = dirname(fileURLToPath(import.meta.url));
const backendRoot = resolve(serviceDir, "../..");
const projectRoot = resolve(backendRoot, "..");
const configuredPath = process.env.AGENT_CONFIG_DB_PATH?.trim();
const defaultDbPath = resolve(backendRoot, "data", "fortune-tarot.sqlite");
const dbPath = configuredPath
  ? isAbsolute(configuredPath)
    ? configuredPath
    : resolve(projectRoot, configuredPath)
  : defaultDbPath;
const legacySourcePath = resolve(backendRoot, "backend", "data", "fortune-tarot.sqlite");
const migrationBackupDir = resolve(projectRoot, "backups", "db-migrations");

let database: DatabaseSync | null = null;
let initError: Error | null = null;

const tableSql = `
  CREATE TABLE IF NOT EXISTS agent_configs (
    address TEXT PRIMARY KEY,
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    api_key TEXT NOT NULL,
    base_url TEXT,
    custom_prompt TEXT,
    custom_framework TEXT,
    strategy_json TEXT,
    updated_at INTEGER NOT NULL
  )
`;

function timestampForFile() {
  const now = new Date();
  const yyyy = String(now.getFullYear());
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const mi = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  return `${yyyy}${mm}${dd}-${hh}${mi}${ss}`;
}

function backupFile(sourcePath: string, suffix: string) {
  mkdirSync(migrationBackupDir, { recursive: true });
  const backupPath = resolve(migrationBackupDir, `fortune-tarot-${suffix}-${timestampForFile()}.sqlite`);
  copyFileSync(sourcePath, backupPath);
  return backupPath;
}

function createUsableDb(path: string) {
  mkdirSync(dirname(path), { recursive: true });

  try {
    const db = new DatabaseSync(path);
    db.exec(tableSql);
    return db;
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown sqlite error";
    const looksLikeIoError = message.toLowerCase().includes("disk i/o");
    if (looksLikeIoError && existsSync(path)) {
      let quarantinePath = "";
      try {
        quarantinePath = backupFile(path, "corrupted");
      } catch (backupError) {
        const backupMessage = backupError instanceof Error ? backupError.message : String(backupError);
        console.warn(
          `[agent-config-store] failed to backup corrupted sqlite (${path}): ${backupMessage}; continue recreate`
        );
      }
      rmSync(path, { force: true });
      if (quarantinePath) {
        console.warn(`[agent-config-store] corrupted sqlite moved to backup: ${quarantinePath}`);
      } else {
        console.warn(`[agent-config-store] corrupted sqlite removed without backup: ${path}`);
      }
      const db = new DatabaseSync(path);
      db.exec(tableSql);
      return db;
    }

    throw error;
  }
}

function migrateLegacyRows(targetDb: DatabaseSync) {
  if (configuredPath) {
    return;
  }

  if (!existsSync(legacySourcePath) || legacySourcePath === dbPath) {
    return;
  }

  const legacyDb = new DatabaseSync(legacySourcePath, { readOnly: true });
  try {
    const legacyTable = legacyDb
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='agent_configs'")
      .get() as { name?: string } | undefined;

    if (legacyTable?.name !== "agent_configs") {
      return;
    }

    const rows = legacyDb
      .prepare(
        `
          SELECT address, provider, model, api_key, base_url, custom_prompt, custom_framework, strategy_json, updated_at
          FROM agent_configs
        `
      )
      .all() as AgentConfigRow[];

    if (rows.length === 0) {
      return;
    }

    const backupPath = backupFile(legacySourcePath, "legacy-before-migration");
    const upsert = targetDb.prepare(
      `
        INSERT INTO agent_configs (
          address, provider, model, api_key, base_url, custom_prompt, custom_framework, strategy_json, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(address) DO UPDATE SET
          provider = excluded.provider,
          model = excluded.model,
          api_key = excluded.api_key,
          base_url = excluded.base_url,
          custom_prompt = excluded.custom_prompt,
          custom_framework = excluded.custom_framework,
          strategy_json = excluded.strategy_json,
          updated_at = excluded.updated_at
        WHERE excluded.updated_at >= agent_configs.updated_at
      `
    );

    let migratedCount = 0;
    for (const row of rows) {
      const result = upsert.run(
        row.address.toLowerCase(),
        row.provider,
        row.model,
        row.api_key,
        row.base_url,
        row.custom_prompt,
        row.custom_framework,
        row.strategy_json,
        row.updated_at
      );
      migratedCount += Number(result.changes ?? 0);
    }

    console.info(
      `[agent-config-store] migrated ${migratedCount} rows from legacy db (${legacySourcePath}) to ${dbPath}; backup=${backupPath}`
    );
  } finally {
    legacyDb.close();
  }
}

try {
  database = createUsableDb(dbPath);
  migrateLegacyRows(database);
  const count = database.prepare("SELECT COUNT(1) AS count FROM agent_configs").get() as { count: number };
  console.info(`[agent-config-store] sqlite db path: ${dbPath} (rows=${count.count})`);
} catch (error) {
  initError = error instanceof Error ? error : new Error("unknown sqlite init error");
  console.error(`[agent-config-store] sqlite init failed: ${initError.message}`);
  database = null;
}

function normalizeAddress(address: string) {
  return address.toLowerCase();
}

function parseStrategy(strategyJson: string | null) {
  if (!strategyJson) {
    return undefined;
  }

  try {
    return JSON.parse(strategyJson) as AgentConfig["strategy"];
  } catch {
    return undefined;
  }
}

function requireDb() {
  if (database) {
    return database;
  }

  throw new AppError(
    "AGENT_CONFIG_STORAGE_UNAVAILABLE",
    `配置存储不可用，请检查 SQLite：${initError?.message || "数据库初始化失败"}`,
    500
  );
}

export function saveAgentConfigByAddress(address: string, config: AgentConfig) {
  const db = requireDb();
  const normalizedAddress = normalizeAddress(address);
  const updatedAt = Date.now();
  const strategyJson = config.strategy ? JSON.stringify(config.strategy) : null;

  db.prepare(
    `
      INSERT INTO agent_configs (
        address, provider, model, api_key, base_url, custom_prompt, custom_framework, strategy_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(address) DO UPDATE SET
        provider = excluded.provider,
        model = excluded.model,
        api_key = excluded.api_key,
        base_url = excluded.base_url,
        custom_prompt = excluded.custom_prompt,
        custom_framework = excluded.custom_framework,
        strategy_json = excluded.strategy_json,
        updated_at = excluded.updated_at
    `
  ).run(
    normalizedAddress,
    config.provider,
    config.model,
    config.apiKey,
    config.baseUrl ?? null,
    config.customPrompt ?? null,
    config.customFramework ?? null,
    strategyJson,
    updatedAt
  );
}

export function getAgentConfigByAddress(address: string): (AgentConfig & { updatedAt: number }) | null {
  const db = requireDb();
  const normalizedAddress = normalizeAddress(address);
  const row = db
    .prepare(
      `
        SELECT provider, model, api_key, base_url, custom_prompt, custom_framework, strategy_json, updated_at
        FROM agent_configs
        WHERE address = ?
      `
    )
    .get(normalizedAddress) as AgentConfigRow | undefined;

  if (!row) {
    return null;
  }

  return {
    provider: row.provider,
    model: row.model,
    apiKey: row.api_key,
    baseUrl: row.base_url ?? undefined,
    customPrompt: row.custom_prompt ?? undefined,
    customFramework: row.custom_framework ?? undefined,
    strategy: parseStrategy(row.strategy_json),
    updatedAt: row.updated_at
  };
}

export function clearAgentConfigByAddress(address: string) {
  const db = requireDb();
  db.prepare("DELETE FROM agent_configs WHERE address = ?").run(normalizeAddress(address));
}
