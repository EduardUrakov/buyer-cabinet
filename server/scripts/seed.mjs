// Применяет server/sql/seed.sql.
// Запуск: npm run db:seed (требует DATABASE_URL).

import { loadEnvFile } from "node:process";
try {
  loadEnvFile();
} catch {}

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedPath = path.resolve(__dirname, "../sql/seed.sql");

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error("DATABASE_URL не задан — seed пропущен.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: dbUrl });
await client.connect();
try {
  let skip = false;
  // --if-empty: заполнять только пустую БД (не сбрасывать демо-состояние при рестартах).
  if (process.argv.includes("--if-empty")) {
    const { rows } = await client.query("SELECT COUNT(*)::int AS n FROM orders");
    if (rows[0].n > 0) {
      console.log("seed skipped: orders table is not empty");
      skip = true;
    }
  }
  if (!skip) {
    const sql = fs.readFileSync(seedPath, "utf8");
    await client.query(sql);
    console.log("seed done");
  }
} finally {
  await client.end();
}
