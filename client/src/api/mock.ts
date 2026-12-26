// Учебные данные демо-сценариев. Используются только в dev, когда API недоступен.
// База (сценарий matching) лежит в public/mock/order.json — её грузит fetch-фолбэк в api.ts.

import type {
  OrderEvent,
  OrderItem,
  OrderView,
  ProcessingStatus,
  Scenario,
  TimelineStep,
} from '../types';

interface StepDef {
  key: string;
  label: string;
  hint: string;
}

const STEPS: StepDef[] = [
  { key: 'received', label: 'Заявка получена', hint: 'Заявка зарегистрирована, менеджер скоро приступит' },
  { key: 'matching', label: 'Подбор товаров', hint: 'Менеджер подбирает позиции под ваш запрос' },
  { key: 'quoted', label: 'Счёт сформирован', hint: 'Счёт готов к оплате' },
  { key: 'ready_for_shipment', label: 'Готовится отгрузка', hint: 'Склад комплектует и упаковывает заказ' },
  { key: 'shipped', label: 'Отгружено', hint: 'Заказ передан в доставку' },
];

const STATUS_ORDER: ProcessingStatus[] = ['received', 'matching', 'quoted', 'ready_for_shipment', 'shipped'];

const STEP_AT: Record<string, string> = {
  received: '2026-12-24T10:12:00+05:00',
  matching: '2026-12-24T14:30:00+05:00',
  quoted: '2026-12-25T09:15:00+05:00',
  ready_for_shipment: '2026-12-25T16:40:00+05:00',
  shipped: '2026-12-26T08:00:00+05:00',
};

// Позиция №10 после подбора (для сценариев quoted / paid / shipped).
const ITEM_10_QUOTED: Partial<OrderItem> = {
  supplierName: 'Тройник ПВХ редукционный DN160×110, 45°',
  supplierSku: 'DEMO-010',
  unitPriceKopecks: 342100,
  lineTotalKopecks: 1368400,
  shippingEta: '3-5 рабочих дней после оплаты',
};

// 131 786 ₽ (9 позиций) + 13 684 ₽ (позиция №10).
const TOTAL_QUOTED_KOPECKS = 14547000;

function buildTimeline(current: ProcessingStatus): TimelineStep[] {
  const idx = STATUS_ORDER.indexOf(current);
  return STEPS.map((step, i) => {
    const isCurrent = i === idx;
    // Статусы-рубежи («счёт сформирован», «отгружено») — шаг одновременно done и current.
    // Статусы-процессы («подбор товаров», «готовится отгрузка») — текущий шаг ещё не завершён.
    const doneWhenCurrent = current === 'quoted' || current === 'shipped';
    const done = i < idx || (doneWhenCurrent && isCurrent);
    return {
      key: step.key,
      label: step.label,
      hint: step.hint,
      at: done ? STEP_AT[step.key] : null,
      done,
      current: isCurrent,
    };
  });
}

function buildEvents(scenario: Scenario): OrderEvent[] {
  const created: OrderEvent = {
    key: 'created',
    at: '2026-12-24T10:12:00+05:00',
    title: 'Заявка получена',
    text: 'Мы зарегистрировали вашу заявку и передали её менеджеру.',
  };

  switch (scenario) {
    case 'matching':
      return [
        created,
        {
          key: 'matching_started',
          at: '2026-12-24T14:30:00+05:00',
          title: 'Подбор начат',
          text: 'Менеджер подбирает позиции. Подобрано 9 из 10 — позиция №10 ещё в работе.',
        },
        {
          key: 'invoice_draft',
          at: '2026-12-24T16:05:00+05:00',
          title: 'Счёт сформирован (предварительный)',
          text: 'Сумма может измениться после подбора позиции №10.',
        },
      ];
    case 'quoted':
      return [
        created,
        {
          key: 'matching_done',
          at: '2026-12-24T14:30:00+05:00',
          title: 'Подбор завершён',
          text: 'Все 10 позиций подобраны.',
        },
        {
          key: 'invoice_final',
          at: '2026-12-25T09:15:00+05:00',
          title: 'Счёт сформирован',
          text: 'Итоговая сумма зафиксирована, счёт готов к оплате.',
        },
      ];
    case 'paid':
      return [
        created,
        {
          key: 'matching_done',
          at: '2026-12-24T14:30:00+05:00',
          title: 'Подбор завершён',
          text: 'Все 10 позиций подобраны.',
        },
        {
          key: 'invoice_final',
          at: '2026-12-25T09:15:00+05:00',
          title: 'Счёт сформирован',
          text: 'Итоговая сумма зафиксирована.',
        },
        {
          key: 'payment',
          at: '2026-12-25T15:20:00+05:00',
          title: 'Оплата получена',
          text: 'Счёт оплачен. Заказ передан на склад.',
        },
      ];
    case 'shipped':
      return [
        created,
        {
          key: 'matching_done',
          at: '2026-12-24T14:30:00+05:00',
          title: 'Подбор завершён',
          text: 'Все 10 позиций подобраны.',
        },
        {
          key: 'invoice_final',
          at: '2026-12-25T09:15:00+05:00',
          title: 'Счёт сформирован',
          text: 'Итоговая сумма зафиксирована.',
        },
        {
          key: 'payment',
          at: '2026-12-25T15:20:00+05:00',
          title: 'Оплата получена',
          text: 'Счёт оплачен. Заказ передан на склад.',
        },
        {
          key: 'shipped',
          at: '2026-12-26T08:00:00+05:00',
          title: 'Заказ отгружен',
          text: 'Заказ передан в доставку.',
        },
      ];
  }
}

/** Применяет демо-сценарий к базовому (matching) состоянию заявки. */
export function applyMockScenario(base: OrderView, scenario: Scenario): OrderView {
  if (scenario === 'matching') {
    return { ...base, demoScenario: scenario };
  }

  const allMatched: OrderItem[] = base.items.map((item) =>
    item.status === 'pending' ? { ...item, ...ITEM_10_QUOTED, status: 'matched' as const } : item,
  );

  const processingStatus: ProcessingStatus =
    scenario === 'quoted' ? 'quoted' : scenario === 'paid' ? 'ready_for_shipment' : 'shipped';

  const paymentStatus = scenario === 'paid' || scenario === 'shipped' ? 'paid' : 'unpaid';

  return {
    ...base,
    processingStatus,
    paymentStatus,
    processedCount: 10,
    pendingCount: 0,
    totalKopecks: TOTAL_QUOTED_KOPECKS,
    items: allMatched,
    invoice: { ...base.invoice, final: true },
    timeline: buildTimeline(processingStatus),
    events: buildEvents(scenario),
    demoScenario: scenario,
  };
}
