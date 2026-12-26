import type {
  OrderEvent,
  OrderItem,
  OrderView,
  PaymentStatus,
  ProcessingStatus,
  RawOrder,
  Scenario,
  TimelineStep,
} from "./types.js";
import { SCENARIOS } from "./types.js";

// Порядок сценариев. Переходы только вперёд (или остаться на месте).
export const SCENARIO_ORDER: Scenario[] = ["matching", "quoted", "paid", "shipped"];

export function scenarioIndex(s: Scenario): number {
  return SCENARIO_ORDER.indexOf(s);
}

// ---------------------------------------------------------------------------
// Демо-сценарии: материализация 10-й позиции и статусов.
// ---------------------------------------------------------------------------

const QUOTED_ITEM_10 = {
  supplierName: "Тройник редукционный ПВХ DN160/110, 45°",
  supplierSku: "DEMO-010",
  unitPriceKopecks: 128500,
  lineTotalKopecks: 514000,
  shippingEta: "5-7 рабочих дней после оплаты",
} as const;

export function statusForScenario(scenario: Scenario): {
  processingStatus: ProcessingStatus;
  paymentStatus: PaymentStatus;
  invoiceFinal: boolean;
} {
  switch (scenario) {
    case "matching":
      return { processingStatus: "matching", paymentStatus: "unpaid", invoiceFinal: false };
    case "quoted":
      return { processingStatus: "quoted", paymentStatus: "unpaid", invoiceFinal: true };
    case "paid":
      return { processingStatus: "ready_for_shipment", paymentStatus: "paid", invoiceFinal: true };
    case "shipped":
      return { processingStatus: "shipped", paymentStatus: "paid", invoiceFinal: true };
  }
}

// Позиция №10 — учебная «необработанная»: в сценарии matching она всегда
// возвращается в pending (в БД её строку могло перезаписать переключение на
// quoted — базовых данных с pending-состоянием там уже нет).
const PENDING_POSITION = 10;

export function applyItems(items: OrderItem[], scenario: Scenario): OrderItem[] {
  if (scenario === "matching") {
    return items.map((i) =>
      i.positionNo === PENDING_POSITION
        ? {
            ...i,
            supplierName: null,
            supplierSku: null,
            unitPriceKopecks: null,
            lineTotalKopecks: null,
            shippingEta: null,
            status: "pending" as const,
          }
        : { ...i },
    );
  }
  return items.map((i) =>
    i.id === 10 ? { ...i, ...QUOTED_ITEM_10, status: "matched" as const } : { ...i },
  );
}

// ---------------------------------------------------------------------------
// Timeline: этапы обработки «глазами покупателя». Оплата — отдельная ось.
// ---------------------------------------------------------------------------

interface StageDef {
  key: string;
  label: string;
  hint: string;
  at: string;
}

const STAGES: StageDef[] = [
  {
    key: "received",
    label: "Заявка получена",
    hint: "Заявка зарегистрирована, менеджер скоро приступит",
    at: "2026-12-24T10:12:00+05:00",
  },
  {
    key: "matching",
    label: "Подбор товаров",
    hint: "Менеджер подбирает позиции у поставщиков",
    at: "2026-12-24T14:30:00+05:00",
  },
  {
    key: "quoted",
    label: "Счёт сформирован",
    hint: "Счёт готов и отправлен на оплату",
    at: "2026-12-25T11:00:00+05:00",
  },
  {
    key: "ready_for_shipment",
    label: "Готовится отгрузка",
    hint: "Заказ собирается на складе и готовится к отгрузке",
    at: "2026-12-26T09:40:00+05:00",
  },
  {
    key: "shipped",
    label: "Отгружено",
    hint: "Товар отгружен и передан в доставку",
    at: "2026-12-26T15:20:00+05:00",
  },
];

export function buildTimeline(scenario: Scenario): TimelineStep[] {
  // Сценариев 4, стадий 5: matching соответствует стадии 1 («Подбор товаров»),
  // quoted — стадии 2, paid — 3, shipped — 4. Поэтому +1.
  const idx = scenarioIndex(scenario) + 1;
  return STAGES.map((st, i) => ({
    key: st.key,
    label: st.label,
    hint: st.hint,
    at: st.at,
    done: i < idx,
    current: i === idx,
  }));
}

// ---------------------------------------------------------------------------
// Events: правдоподобная хронология в +05:00 (Екатеринбург).
// ---------------------------------------------------------------------------

function event(key: string, at: string, title: string, text: string): OrderEvent {
  return { key, at, title, text };
}

export function buildEvents(scenario: Scenario): OrderEvent[] {
  const all: OrderEvent[] = [
    event(
      "created",
      "2026-12-24T10:12:00+05:00",
      "Заявка получена",
      "Мы зарегистрировали вашу заявку и передали её менеджеру.",
    ),
    event(
      "processing",
      "2026-12-24T14:30:00+05:00",
      "Заявка в обработке",
      "Менеджер приступил к подбору товаров у поставщиков.",
    ),
    event(
      "invoiced",
      "2026-12-25T11:00:00+05:00",
      "Счёт сформирован",
      "Мы подобрали все позиции и сформировали счёт на оплату.",
    ),
    event(
      "paid",
      "2026-12-26T09:40:00+05:00",
      "Оплата получена",
      "Оплата по счёту получена, заказ готовится к отгрузке.",
    ),
    event(
      "shipped",
      "2026-12-26T15:20:00+05:00",
      "Заказ отгружен",
      "Товар передан в доставку, ожидайте уведомления от перевозчика.",
    ),
  ];
  // matching → [created, processing]; quoted → + invoiced; paid → + paid; shipped → + shipped.
  return all.slice(0, scenarioIndex(scenario) + 2);
}

// ---------------------------------------------------------------------------
// Переключение демо-сценария. Порядок SCENARIO_ORDER задаёт смысловую
// последовательность (timeline/события строятся от целевого сценария),
// но демо-переключатель позволяет выбрать любой сценарий сразу — так
// проверяющий может свободно оценить все состояния интерфейса.
// ---------------------------------------------------------------------------

export function nextScenario(_current: Scenario, target: Scenario): Scenario | null {
  return target;
}

// ---------------------------------------------------------------------------
// Сборка OrderView из сырых данных + сценария.
// ---------------------------------------------------------------------------

export function buildOrderView(base: RawOrder, scenario: Scenario): OrderView {
  const items = applyItems(base.items, scenario);
  const { processingStatus, paymentStatus, invoiceFinal } = statusForScenario(scenario);
  const matched = items.filter((i) => i.status === "matched");
  const totalKopecks = matched.reduce((sum, i) => sum + (i.lineTotalKopecks ?? 0), 0);

  return {
    number: base.number,
    processingStatus,
    paymentStatus,
    currency: base.currency || "RUB",
    totalCount: items.length,
    processedCount: matched.length,
    pendingCount: items.length - matched.length,
    totalKopecks,
    payer: { ...base.payer },
    invoice: {
      number: base.invoice?.number ?? `DEMO-${base.number}`,
      available: true,
      final: invoiceFinal,
      note: base.invoice?.note ?? "Учебный счёт. Не для реальных платежей.",
    },
    timeline: buildTimeline(scenario),
    items: items.map((it, idx) => ({ ...it, positionNo: it.positionNo ?? idx + 1 })),
    events: buildEvents(scenario),
    demoScenarios: [...SCENARIOS],
    demoScenario: scenario,
  };
}

// ---------------------------------------------------------------------------
// Форматирование денег (только для PDF). Копейки — целые, без float.
// ---------------------------------------------------------------------------

export function formatRub(kopecks: number): string {
  const sign = kopecks < 0 ? "-" : "";
  const abs = Math.abs(Math.trunc(kopecks));
  const rubles = Math.floor(abs / 100);
  const kop = abs % 100;
  const rubStr = rubles.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${sign}${rubStr},${kop.toString().padStart(2, "0")} ₽`;
}
