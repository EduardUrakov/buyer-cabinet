import { fileURLToPath } from "node:url";
import path from "node:path";

// В dev (tsx) этот файл лежит в src/, в build — в dist/. Оба — на один уровень
// ниже корня server/, поэтому ".." отсюда даёт корень server/.
const here = path.dirname(fileURLToPath(import.meta.url));
export const serverRoot = path.resolve(here, "..");

export const config = {
  env: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 8080),
  databaseUrl: process.env.DATABASE_URL ?? "",
  dataFile:
    process.env.DATA_FILE ??
    path.resolve(serverRoot, "../data/order-853933.json"),
  clientDist:
    process.env.CLIENT_DIST ?? path.resolve(serverRoot, "../client/dist"),
  fontsDir: path.resolve(serverRoot, "assets/fonts"),
};
