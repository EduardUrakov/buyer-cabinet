import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // worker_threads — надёжнее и быстрее для небольшого набора тестов.
    pool: "threads",
  },
});
