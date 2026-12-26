import fs from "node:fs";
import pg from "pg";
import { config } from "./config.js";
import { buildEvents, buildOrderView, nextScenario } from "./domain.js";
import { invalidTransition, notFound } from "./errors.js";
import type { OrderEvent, OrderView, RawOrder, Scenario } from "./types.js";

// BIGINT (int8) возвращается node-postgres как строка — парсим в число.
pg.types.setTypeParser(20, (value: string) => Number(value));

export interface OrderStore {
  readonly mode: "demo" | "db";
  getOrder(number: string): Promise<OrderView | null>;
  setScenario(number: string, scenario: Scenario): Promise<OrderView>;
  ping(): Promise<boolean>;
}

// ---------------------------------------------------------------------------
// Demo-режим: данные из data/order-853933.json, сценарий — в памяти процесса.
// ---------------------------------------------------------------------------

class DemoStore implements OrderStore {
  readonly mode = "demo" as const;
  private readonly base: RawOrder;
  private scenario: Scenario = "matching";

  constructor() {
    const raw = fs.readFileSync(config.dataFile, "utf8");
    this.base = JSON.parse(raw) as RawOrder;
    this.base.items = this.base.items.map((it, i) => ({ ...it, positionNo: i + 1 }));
  }

  async getOrder(number: string): Promise<OrderView | null> {
    if (number !== this.base.number) return null;
    return buildOrderView(this.base, this.scenario);
  }

  async setScenario(number: string, scenario: Scenario): Promise<OrderView> {
    if (number !== this.base.number) throw notFound(number);
    const next = nextScenario(this.scenario, scenario);
    if (next === null) throw invalidTransition(this.scenario, scenario);
    this.scenario = next;
    return buildOrderView(this.base, this.scenario);
  }

  async ping(): Promise<boolean> {
    return true;
  }
}

// ---------------------------------------------------------------------------
// БД-режим: PostgreSQL (orders / order_items / order_events).
// ---------------------------------------------------------------------------

function deriveScenario(processingStatus: string, _paymentStatus: string): Scenario {
  switch (processingStatus) {
    case "quoted":
      return "quoted";
    case "ready_for_shipment":
      return "paid";
    case "shipped":
      return "shipped";
    default:
      return "matching";
  }
}

class PgStore implements OrderStore {
  readonly mode = "db" as const;
  private readonly pool: pg.Pool;

  constructor() {
    this.pool = new pg.Pool({ connectionString: config.databaseUrl });
    // idle-клиент не должен ронять процесс при обрыве соединения.
    this.pool.on("error", () => {});
  }

  private async loadRaw(number: string): Promise<{
    raw: RawOrder;
    scenario: Scenario;
    events: OrderEvent[];
    orderId: number;
  } | null> {
    const orderRes = await this.pool.query("SELECT * FROM orders WHERE number = $1", [number]);
    if (orderRes.rowCount === 0) return null;
    const o = orderRes.rows[0];
    const itemsRes = await this.pool.query(
      "SELECT * FROM order_items WHERE order_id = $1 ORDER BY position_no",
      [o.id],
    );
    const eventsRes = await this.pool.query(
      "SELECT key, at, title, text FROM order_events WHERE order_id = $1 ORDER BY at, id",
      [o.id],
    );
    const raw: RawOrder = {
      number: o.number,
      processingStatus: o.processing_status,
      paymentStatus: o.payment_status,
      currency: o.currency,
      totalCount: o.total_count,
      totalKopecks: o.total_kopecks,
      payer: {
        name: o.payer_name,
        inn: o.payer_inn,
        kpp: o.payer_kpp,
        address: o.payer_address,
        email: o.payer_email,
        isFictional: o.payer_is_fictional,
      },
      invoice: { number: o.invoice_number, note: o.invoice_note },
      items: itemsRes.rows.map((r) => ({
        id: Number(r.id),
        positionNo: r.position_no,
        clientName: r.client_name,
        supplierName: r.supplier_name,
        supplierSku: r.supplier_sku,
        quantity: r.quantity,
        unit: r.unit,
        unitPriceKopecks: r.unit_price_kopecks,
        lineTotalKopecks: r.line_total_kopecks,
        shippingEta: r.shipping_eta,
        status: r.status,
      })),
    };
    const scenario = deriveScenario(o.processing_status, o.payment_status);
    const events: OrderEvent[] = eventsRes.rows.map((r) => ({
      key: r.key,
      at: r.at,
      title: r.title,
      text: r.text,
    }));
    return { raw, scenario, events, orderId: o.id };
  }

  async getOrder(number: string): Promise<OrderView | null> {
    const loaded = await this.loadRaw(number);
    if (!loaded) return null;
    const view = buildOrderView(loaded.raw, loaded.scenario);
    // order_events — источник хронологии; при пустой таблице откат на деривацию.
    if (loaded.events.length > 0) view.events = loaded.events;
    return view;
  }

  async setScenario(number: string, scenario: Scenario): Promise<OrderView> {
    const loaded = await this.loadRaw(number);
    if (!loaded) throw notFound(number);
    const next = nextScenario(loaded.scenario, scenario);
    if (next === null) throw invalidTransition(loaded.scenario, scenario);

    const view = buildOrderView(loaded.raw, next);
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `UPDATE orders
            SET processing_status = $1,
                payment_status    = $2,
                invoice_final     = $3,
                processed_count   = $4,
                total_kopecks     = $5,
                updated_at        = now()
          WHERE id = $6`,
        [
          view.processingStatus,
          view.paymentStatus,
          view.invoice.final,
          view.processedCount,
          view.totalKopecks,
          loaded.orderId,
        ],
      );
      await client.query("DELETE FROM order_items WHERE order_id = $1", [loaded.orderId]);
      for (const it of view.items) {
        await client.query(
          `INSERT INTO order_items
             (order_id, position_no, client_name, supplier_name, supplier_sku,
              quantity, unit, unit_price_kopecks, line_total_kopecks, shipping_eta, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [
            loaded.orderId,
            it.positionNo,
            it.clientName,
            it.supplierName,
            it.supplierSku,
            it.quantity,
            it.unit,
            it.unitPriceKopecks,
            it.lineTotalKopecks,
            it.shippingEta,
            it.status,
          ],
        );
      }
      await client.query("DELETE FROM order_events WHERE order_id = $1", [loaded.orderId]);
      for (const ev of buildEvents(next)) {
        await client.query(
          "INSERT INTO order_events (order_id, key, at, title, text) VALUES ($1,$2,$3,$4,$5)",
          [loaded.orderId, ev.key, ev.at, ev.title, ev.text],
        );
      }
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
    return view;
  }

  async ping(): Promise<boolean> {
    try {
      await this.pool.query("SELECT 1");
      return true;
    } catch {
      return false;
    }
  }
}

export function createStore(): OrderStore {
  if (config.databaseUrl) return new PgStore();
  return new DemoStore();
}
