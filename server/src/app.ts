import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import fs from "node:fs";
import path from "node:path";
import { config } from "./config.js";
import { AppError, invalidScenario, invoiceUnavailable, notFound } from "./errors.js";
import { generateInvoicePdf } from "./invoice.js";
import { createStore, type OrderStore } from "./store.js";
import { isScenario } from "./types.js";

export function buildApp(store: OrderStore = createStore()): express.Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  if (config.env !== "test") {
    app.use(morgan(config.env === "production" ? "combined" : "dev"));
  }
  app.use(express.json());

  app.get("/api/health", async (_req, res) => {
    const dbUp = await store.ping();
    const db = store.mode === "demo" ? "demo" : dbUp ? "connected" : "unavailable";
    res.json({ status: "ok", db, ts: new Date().toISOString() });
  });

  app.get("/api/orders/:number", async (req, res) => {
    const order = await store.getOrder(req.params.number);
    if (!order) throw notFound(req.params.number);
    res.json(order);
  });

  app.post("/api/orders/:number/demo", async (req, res) => {
    const scenario = (req.body as { scenario?: unknown } | undefined)?.scenario;
    if (!isScenario(scenario)) throw invalidScenario(scenario);
    const order = await store.setScenario(req.params.number, scenario);
    res.json(order);
  });

  app.get("/api/orders/:number/invoice.pdf", async (req, res) => {
    const order = await store.getOrder(req.params.number);
    if (!order) throw notFound(req.params.number);
    if (!order.invoice.available) throw invoiceUnavailable(req.params.number);
    const pdf = await generateInvoicePdf(order);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="invoice-${order.invoice.number}.pdf"`,
    );
    res.send(pdf);
  });

  // 404 для неизвестных API-путей.
  app.use("/api", (req, res) => {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: `Ресурс не найден: ${req.method} ${req.originalUrl}` },
    });
  });

  // Статика собранного клиента + SPA-fallback.
  if (fs.existsSync(config.clientDist)) {
    app.use(express.static(config.clientDist));
    app.use((req, res, next) => {
      if (req.method !== "GET") return next();
      const indexFile = path.join(config.clientDist, "index.html");
      if (fs.existsSync(indexFile)) return res.sendFile(indexFile);
      next();
    });
  }

  // Обработчик ошибок.
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.status).json({ error: { code: err.code, message: err.message } });
      return;
    }
    console.error("[buyer-cabinet] unhandled error:", err);
    res.status(500).json({ error: { code: "INTERNAL", message: "Внутренняя ошибка сервера" } });
  });

  return app;
}
