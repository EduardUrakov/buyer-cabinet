export const SCENARIOS = ["matching", "quoted", "paid", "shipped"] as const;
export type Scenario = (typeof SCENARIOS)[number];

export function isScenario(value: unknown): value is Scenario {
  return (
    typeof value === "string" &&
    (SCENARIOS as readonly string[]).includes(value)
  );
}

export type ItemStatus = "matched" | "pending";
export type ProcessingStatus =
  | "received"
  | "matching"
  | "quoted"
  | "ready_for_shipment"
  | "shipped";
export type PaymentStatus = "unpaid" | "paid";

export interface OrderItem {
  id: number;
  positionNo: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: ItemStatus;
}

export interface Payer {
  name: string;
  inn: string;
  kpp: string;
  address: string;
  email: string;
  isFictional: boolean;
}

export interface TimelineStep {
  key: string;
  label: string;
  hint: string;
  at: string;
  done: boolean;
  current: boolean;
}

export interface OrderEvent {
  key: string;
  at: string;
  title: string;
  text: string;
}

export interface OrderView {
  number: string;
  processingStatus: ProcessingStatus;
  paymentStatus: PaymentStatus;
  currency: string;
  totalCount: number;
  processedCount: number;
  pendingCount: number;
  totalKopecks: number;
  payer: Payer;
  invoice: {
    number: string;
    available: boolean;
    final: boolean;
    note: string;
  };
  timeline: TimelineStep[];
  items: OrderItem[];
  events: OrderEvent[];
  demoScenarios: Scenario[];
  demoScenario: Scenario;
}

// Сырое представление заявки из источника (JSON в demo, БД в db-режиме).
export interface RawOrder {
  number: string;
  processingStatus: string;
  paymentStatus: string;
  currency: string;
  totalCount: number;
  totalKopecks: number;
  payer: Payer;
  invoice: { number: string; note: string };
  items: OrderItem[];
}
