import { describe, expect, it } from "vitest";
import request from "supertest";
import { buildApp } from "../src/app.js";
import { applyItems } from "../src/domain.js";
import type { OrderItem } from "../src/types.js";
import type { Express } from "express";

// Каждый тест получает свежий store (demo-режим, сценарий "matching").
function makeApp(): Express {
  return buildApp();
}

describe("GET /api/health", () => {
  it("возвращает ok в demo-режиме", async () => {
    const res = await request(makeApp()).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.db).toBe("demo");
    expect(typeof res.body.ts).toBe("string");
  });
});

describe("GET /api/orders/:number", () => {
  it("возвращает заявку 853933: 10 позиций, 9 matched, total 13178600", async () => {
    const res = await request(makeApp()).get("/api/orders/853933");
    expect(res.status).toBe(200);
    const o = res.body;
    expect(o.number).toBe("853933");
    expect(o.items).toHaveLength(10);
    expect(o.items.filter((i: { status: string }) => i.status === "matched")).toHaveLength(9);
    expect(o.totalKopecks).toBe(13178600);
    expect(o.processedCount).toBe(9);
    expect(o.pendingCount).toBe(1);
    expect(o.processingStatus).toBe("matching");
    expect(o.paymentStatus).toBe("unpaid");
    expect(o.invoice.final).toBe(false);
    expect(o.demoScenario).toBe("matching");
    // matching = стадия 1 «Подбор товаров»: «Заявка получена» пройдена, «Подбор товаров» — текущая
    expect(o.timeline[0].done).toBe(true);
    expect(o.timeline[0].current).toBe(false);
    expect(o.timeline[1].current).toBe(true);
    expect(o.timeline[1].done).toBe(false);
  });

  it("возвращает 404 для неизвестной заявки", async () => {
    const res = await request(makeApp()).get("/api/orders/999999");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});

describe("POST /api/orders/:number/demo", () => {
  it("quoted → 10 matched и total 13692600", async () => {
    const res = await request(makeApp())
      .post("/api/orders/853933/demo")
      .send({ scenario: "quoted" });
    expect(res.status).toBe(200);
    const o = res.body;
    expect(o.demoScenario).toBe("quoted");
    expect(o.processingStatus).toBe("quoted");
    expect(o.invoice.final).toBe(true);
    expect(o.items.filter((i: { status: string }) => i.status === "matched")).toHaveLength(10);
    expect(o.totalKopecks).toBe(13692600);

    const p10 = o.items.find((i: { id: number }) => i.id === 10);
    expect(p10.supplierName).toBe("Тройник редукционный ПВХ DN160/110, 45°");
    expect(p10.supplierSku).toBe("DEMO-010");
    expect(p10.unitPriceKopecks).toBe(128500);
    expect(p10.quantity).toBe(4);
    expect(p10.lineTotalKopecks).toBe(514000);
    expect(p10.status).toBe("matched");
  });

  it("paid → ready_for_shipment + paid", async () => {
    const app = makeApp();
    await request(app).post("/api/orders/853933/demo").send({ scenario: "quoted" });
    const res = await request(app).post("/api/orders/853933/demo").send({ scenario: "paid" });
    expect(res.status).toBe(200);
    expect(res.body.processingStatus).toBe("ready_for_shipment");
    expect(res.body.paymentStatus).toBe("paid");
  });

  it("shipped → shipped + paid", async () => {
    const app = makeApp();
    await request(app).post("/api/orders/853933/demo").send({ scenario: "quoted" });
    await request(app).post("/api/orders/853933/demo").send({ scenario: "paid" });
    const res = await request(app).post("/api/orders/853933/demo").send({ scenario: "shipped" });
    expect(res.status).toBe(200);
    expect(res.body.processingStatus).toBe("shipped");
    expect(res.body.paymentStatus).toBe("paid");
  });

  it("невалидный сценарий → 400 INVALID_SCENARIO", async () => {
    const res = await request(makeApp())
      .post("/api/orders/853933/demo")
      .send({ scenario: "foo" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_SCENARIO");
  });

  it("любой сценарий переключается свободно (демо-режим)", async () => {
    const app = makeApp();
    await request(app).post("/api/orders/853933/demo").send({ scenario: "shipped" });
    const res = await request(app).post("/api/orders/853933/demo").send({ scenario: "matching" });
    expect(res.status).toBe(200);
    expect(res.body.processingStatus).toBe("matching");
    expect(res.body.paymentStatus).toBe("unpaid");
    expect(res.body.totalKopecks).toBe(13178600);
  });

  it("applyItems: возврат к matching сбрасывает позицию №10 в pending (регрессия PgStore)", () => {
    const quoted: OrderItem[] = [
      { id: 1, positionNo: 1, clientName: "a", supplierName: "b", supplierSku: "S1", quantity: 1, unit: "шт.", unitPriceKopecks: 100, lineTotalKopecks: 100, shippingEta: "x", status: "matched" },
      { id: 10, positionNo: 10, clientName: "Тройник DN160/110 45°", supplierName: "Тройник редукционный ПВХ DN160/110, 45°", supplierSku: "DEMO-010", quantity: 4, unit: "шт.", unitPriceKopecks: 128500, lineTotalKopecks: 514000, shippingEta: "5-7 дней", status: "matched" },
    ];
    const back = applyItems(quoted, "matching");
    expect(back[1].status).toBe("pending");
    expect(back[1].supplierName).toBeNull();
    expect(back[1].unitPriceKopecks).toBeNull();
    expect(back[1].lineTotalKopecks).toBeNull();
  });
});

describe("GET /api/orders/:number/invoice.pdf", () => {
  it("возвращает валидный PDF с нужными заголовками", async () => {
    const res = await request(makeApp()).get("/api/orders/853933/invoice.pdf");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("application/pdf");
    expect(res.headers["content-disposition"]).toContain('filename="invoice-DEMO-853933.pdf"');
    expect(Buffer.isBuffer(res.body)).toBe(true);
    expect(res.body.subarray(0, 4).toString()).toBe("%PDF");
  });
});
