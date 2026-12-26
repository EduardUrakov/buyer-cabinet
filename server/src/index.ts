import "./env.js"; // загрузка .env до чтения конфига
import { buildApp } from "./app.js";
import { config } from "./config.js";

const app = buildApp();

app.listen(config.port, () => {
  const mode = config.databaseUrl ? "db" : "demo";
  console.log(`[buyer-cabinet] server listening on http://localhost:${config.port} (mode: ${mode})`);
});
