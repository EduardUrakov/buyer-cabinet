# Контракт API «Кабинет покупателя» (v1)
# Базовый URL: /api

## GET /api/health
→ 200 `{ "status": "ok", "db": "connected" | "demo", "ts": "ISO" }`

## GET /api/orders/:number
Заявка глазами покупателя. number = "853933".

→ 200 OrderView:
```json
{
  "number": "853933",
  "processingStatus": "matching",   // received | matching | quoted | ready_for_shipment | shipped
  "paymentStatus": "unpaid",        // unpaid | paid
  "currency": "RUB",
  "totalCount": 10,
  "processedCount": 9,
  "pendingCount": 1,
  "totalKopecks": 13178600,         // сумма только по оценённым позициям
  "payer": {
    "name": "ООО Учебный покупатель",
    "inn": "0000000000",
    "kpp": "000000000",
    "address": "Учебный адрес, дом 0",
    "email": "buyer@example.com",
    "isFictional": true
  },
  "invoice": {
    "number": "DEMO-853933",
    "available": true,             // счёт можно скачать
    "final": false,                // false = предварительный (итог может измениться)
    "note": "Учебный счёт. Не для реальных платежей."
  },
  "timeline": [
    {
      "key": "received",
      "label": "Заявка получена",
      "hint": "Заявка зарегистрирована, менеджер скоро приступит",
      "at": "2026-12-24T10:12:00+05:00",
      "done": true,
      "current": false
    }
  ],
  "items": [
    {
      "id": 1,
      "positionNo": 1,
      "clientName": "Труба НПВХ для наружной канализации SN4 Ду110, 3 м",
      "supplierName": "Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм",
      "supplierSku": "DEMO-001",
      "quantity": 8,
      "unit": "шт.",
      "unitPriceKopecks": 203800,
      "lineTotalKopecks": 1630400,
      "shippingEta": "2-3 рабочих дня после оплаты",
      "status": "matched"          // matched | pending
    }
  ],
  "events": [
    {
      "key": "created",
      "at": "2026-12-24T10:12:00+05:00",
      "title": "Заявка получена",
      "text": "Мы зарегистрировали вашу заявку и передали её менеджеру."
    }
  ],
  "demoScenarios": ["matching", "quoted", "paid", "shipped"],
  "demoScenario": "matching"
}
```

## POST /api/orders/:number/demo
Переключение демо-сценария (только для прототипа; в реальной системе статусы меняет backoffice).
Body: `{ "scenario": "matching" | "quoted" | "paid" | "shipped" }`
→ 200 OrderView (обновлённый).

Сценарии (демо-переключатель позволяет выбрать любой из них — timeline/события
строятся от целевого сценария):
- `matching` — 9/10 подобрано, позиция №10 в подборе; счёт предварительный (131 786 ₽). Учебное состояние.
- `quoted`   — все 10 подобрано; счёт финальный; сумма пересчитана по 10 позициям.
- `paid`     — счёт оплачен; обработка = ready_for_shipment, готовится отгрузка.
- `shipped`  — товар отгружен; обработка = shipped.

## GET /api/orders/:number/invoice.pdf
→ 200 `application/pdf`, имя файла `invoice-<INVOICE_NUMBER>.pdf`.
Генерируется на сервере из текущего состояния заявки (pdf-lib). В сценарии matching включает
оценённые позиции и пометку «Предварительный счёт — итог может измениться».

Ошибки: `{ "error": { "code": "NOT_FOUND", "message": "..." } }` + 404/400/500.
Все суммы — целые копейки (без float-ошибок). Форматирование валюты — на клиенте.
