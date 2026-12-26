// Типы из контракта API (docs/API.md). Все суммы — целые копейки.

export type ProcessingStatus =
  | 'received'
  | 'matching'
  | 'quoted'
  | 'ready_for_shipment'
  | 'shipped';

export type PaymentStatus = 'unpaid' | 'paid';

export type ItemStatus = 'matched' | 'pending';

export type Scenario = 'matching' | 'quoted' | 'paid' | 'shipped';

export interface Payer {
  name: string;
  inn: string;
  kpp: string;
  address: string;
  email: string;
  isFictional: boolean;
}

export interface Invoice {
  number: string;
  available: boolean;
  final: boolean;
  note: string;
}

export interface TimelineStep {
  key: string;
  label: string;
  hint: string;
  at: string | null;
  done: boolean;
  current: boolean;
}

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
  invoice: Invoice;
  timeline: TimelineStep[];
  items: OrderItem[];
  events: OrderEvent[];
  demoScenarios: Scenario[];
  demoScenario: Scenario;
}
