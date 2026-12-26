-- seed.sql — сгенерировано автоматически из data/order-853933.json (npm run db:generate-seed).
-- Состояние: matching (9/10 подобрано). Идемпотентно: можно запускать повторно.

BEGIN;

INSERT INTO orders (
  number, processing_status, payment_status, currency,
  total_count, processed_count, total_kopecks,
  invoice_number, invoice_available, invoice_final, invoice_note,
  payer_name, payer_inn, payer_kpp, payer_address, payer_email, payer_is_fictional
) VALUES (
  '853933', 'matching', 'unpaid', 'RUB',
  10, 9, 13178600,
  'DEMO-853933', TRUE, FALSE, 'Учебный счёт. Не для реальных платежей.',
  'ООО Учебный покупатель', '0000000000', '000000000', 'Учебный адрес, дом 0', 'buyer@example.com', TRUE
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

DELETE FROM order_items WHERE order_id = (SELECT id FROM orders WHERE number = '853933');
INSERT INTO order_items
  (order_id, position_no, client_name, supplier_name, supplier_sku, quantity, unit, unit_price_kopecks, line_total_kopecks, shipping_eta, status)
SELECT o.id, v.*
FROM (VALUES
  (1, 'Труба НПВХ для наружной канализации SN4 Ду110, 3 м', 'Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм', 'DEMO-001', 8, 'шт.', 203800, 1630400, '2-3 рабочих дня после оплаты', 'matched'),
  (2, 'Труба НПВХ SN4 Ду110, 2 м', 'Труба ПВХ для наружной канализации DN110 SN4, 2000 мм', 'DEMO-002', 32, 'шт.', 90500, 2896000, '2-3 рабочих дня после оплаты', 'matched'),
  (3, 'Отвод DN110 45°', 'Отвод ПВХ для наружной канализации DN110, 45°', 'DEMO-003', 12, 'шт.', 41000, 492000, '2-3 рабочих дня после оплаты', 'matched'),
  (4, 'Отвод DN110 87°', 'Отвод ПВХ для наружной канализации DN110, 87°', 'DEMO-004', 10, 'шт.', 45500, 455000, '2-3 рабочих дня после оплаты', 'matched'),
  (5, 'Тройник DN110 45°', 'Тройник ПВХ для наружной канализации DN110, 45°', 'DEMO-005', 6, 'шт.', 98000, 588000, '2-3 рабочих дня после оплаты', 'matched'),
  (6, 'Муфта DN110', 'Муфта ПВХ соединительная для наружной канализации DN110', 'DEMO-006', 14, 'шт.', 26500, 371000, '2-3 рабочих дня после оплаты', 'matched'),
  (7, 'Заглушка DN110', 'Заглушка ПВХ для наружной канализации DN110', 'DEMO-007', 8, 'шт.', 19000, 152000, '2-3 рабочих дня после оплаты', 'matched'),
  (8, 'Труба DN160, 3 м', 'Труба ПВХ для наружной канализации DN160 SN4, 3000 мм', 'DEMO-008', 10, 'шт.', 487000, 4870000, '5-7 рабочих дней после оплаты', 'matched'),
  (9, 'Клапан обратный DN110', 'Клапан обратный канализационный DN110', 'DEMO-009', 2, 'шт.', 862100, 1724200, '5-7 рабочих дней после оплаты', 'matched'),
  (10, 'Тройник DN160/110 45°', NULL, NULL, 4, 'шт.', NULL, NULL, NULL, 'pending')
) AS v(position_no, client_name, supplier_name, supplier_sku, quantity, unit, unit_price_kopecks, line_total_kopecks, shipping_eta, status),
orders o
WHERE o.number = '853933';

DELETE FROM order_events WHERE order_id = (SELECT id FROM orders WHERE number = '853933');
INSERT INTO order_events (order_id, key, at, title, text)
SELECT o.id, v.*
FROM (VALUES
  ('created', '2026-12-24T10:12:00+05:00', 'Заявка получена', 'Мы зарегистрировали вашу заявку и передали её менеджеру.'),
  ('processing', '2026-12-24T14:30:00+05:00', 'Заявка в обработке', 'Менеджер приступил к подбору товаров у поставщиков.')
) AS v(key, at, title, text),
orders o
WHERE o.number = '853933';

COMMIT;
