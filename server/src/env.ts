import { loadEnvFile } from "node:process";

// Загружаем .env из CWD (server/) до того, как config.ts прочитает переменные.
// Импортируется ПЕРВЫМ в index.ts — порядок import в ESM гарантирует оценку.
try {
  loadEnvFile();
} catch {
  // .env отсутствует — используем переменные окружения процесса как есть.
}
