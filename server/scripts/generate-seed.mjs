// Генерирует server/sql/seed.sql из data/order-853933.json.
// Запуск: npm run db:generate-seed
//
// ВАЖНО: события созданной заявки дублируют buildEvents("matching") из
// src/domain.ts (канонический источник хронологии). Если меняешь события в
// domain.ts — обнови их и здесь.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.resolve(__dirname, "../../data/order-853933.json");
const outPath = path.resolve(__dirname, "../sql/seed.sql");

const order = JSON.parse(fs.readFileSync(dataPath, "utf8"));

const esc = (v) => (v === null || v === undefined ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
const num = (v) => (v === null || v === undefined ? "NULL" : String(v));

const number = order.number;
const invoice = order.invoice;
const payer = order.payer;

const itemsValues = order.items
  .map(
    (it, i) =>
      `  (${i + 1}, ${esc(it.clientName)}, ${esc(it.supplierName)}, ${esc(it.supplierSku)}, ${num(it.quantity)}, ${esc(
        it.unit,
      )}, ${num(it.unitPriceKopecks)}, ${num(it.lineTotalKopecks)}, ${esc(it.shippingEta)}, ${esc(it.status)})`,
  )
  .join(",\n");

const eventsValues = [
  [
    "created",
    "2026-12-24T10:12:00+05:00",
    "Заявка получена",
    "Мы зарегистрировали вашу заявку и передали её менеджеру.",
  ],
  [
    "processing",
    "2026-12-24T14:30:00+05:00",
    "Заявка в обработке",
    "Менеджер приступил к подбору товаров у поставщиков.",
  ],
]
  .map(
    ([key, at, title, text]) => `  (${esc(key)}, ${esc(at)}, ${esc(title)}, ${esc(text)})`,
  )
  .join(",\n");

const sql = `-- seed.sql — сгенерировано автоматически из data/order-853933.json (npm run db:generate-seed).
-- Состояние: matching (9/10 подобрано). Идемпотентно: можно запускать повторно.

BEGIN;

INSERT INTO orders (
  number, processing_status, payment_status, currency,
  total_count, processed_count, total_kopecks,
  invoice_number, invoice_available, invoice_final, invoice_note,
  payer_name, payer_inn, payer_kpp, payer_address, payer_email, payer_is_fictional
) VALUES (
  ${esc(number)}, ${esc(order.processingStatus)}, ${esc(order.paymentStatus)}, ${esc(order.currency)},
  ${order.totalCount}, ${order.processedCount}, ${order.totalKopecks},
  ${esc(invoice.number)}, TRUE, FALSE, ${esc(invoice.note)},
  ${esc(payer.name)}, ${esc(payer.inn)}, ${esc(payer.kpp)}, ${esc(payer.address)}, ${esc(payer.email)}, ${payer.isFictional ? "TRUE" : "FALSE"}
)
ON CONFLICT (number) DO UPDATE SET
  processing_status = EXCLUDED.processing_status,
  payment_status    = EXCLUDED.payment_status,
  currency          = EXCLUDED.currency,
  total_count       = EXCLUDED.total_count,
  processed_count   = EXCLUDED.processed_count,
  total_kopecks     = EXCLUDED.total_kopecks,
  invoice_number    = EXCLUDED.invoice_number,
  invoice_available = EXCLUDED.invoice_available,
  invoice_final     = EXCLUDED.invoice_final,
  invoice_note      = EXCLUDED.invoice_note,
  payer_name        = EXCLUDED.payer_name,
  payer_inn         = EXCLUDED.payer_inn,
  payer_kpp         = EXCLUDED.payer_kpp,
  payer_address     = EXCLUDED.payer_address,
  payer_email       = EXCLUDED.payer_email,
  payer_is_fictional = EXCLUDED.payer_is_fictional,
  updated_at        = now();

DELETE FROM order_items WHERE order_id = (SELECT id FROM orders WHERE number = ${esc(number)});
INSERT INTO order_items
  (order_id, position_no, client_name, supplier_name, supplier_sku, quantity, unit, unit_price_kopecks, line_total_kopecks, shipping_eta, status)
SELECT o.id, v.*
FROM (VALUES
${itemsValues}
) AS v(position_no, client_name, supplier_name, supplier_sku, quantity, unit, unit_price_kopecks, line_total_kopecks, shipping_eta, status),
orders o
WHERE o.number = ${esc(number)};

DELETE FROM order_events WHERE order_id = (SELECT id FROM orders WHERE number = ${esc(number)});
INSERT INTO order_events (order_id, key, at, title, text)
SELECT o.id, v.*
FROM (VALUES
${eventsValues}
) AS v(key, at, title, text),
orders o
WHERE o.number = ${esc(number)};

COMMIT;
`;

fs.writeFileSync(outPath, sql, "utf8");
console.log(`seed.sql сгенерирован: ${outPath}`);
