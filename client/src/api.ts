import type { OrderView, Scenario } from './types';
import { applyMockScenario } from './api/mock';

export const ORDER_NUMBER = '853933';

const API_BASE: string = import.meta.env.VITE_API_BASE ?? '/api';

// Мок включается только в dev и только если явно не отключён (VITE_USE_MOCK=0).
// В production всегда работает только с реальным API.
const MOCK_ENABLED: boolean = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK !== '0';

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    // Сетевая ошибка (в т.ч. 502 от dev-прокси, когда бэкенд ещё не поднят).
    throw new ApiError('Сервер недоступен. Показаны учебные данные.');
  }

  if (!res.ok) {
    let message = `Ошибка запроса (${res.status})`;
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      if (body?.error?.message) message = body.error.message;
    } catch {
      /* тело не JSON */
    }
    throw new ApiError(message, res.status);
  }

  return (await res.json()) as T;
}

async function fetchMockOrder(): Promise<OrderView> {
  const res = await fetch('/mock/order.json');
  if (!res.ok) throw new ApiError('Не удалось загрузить учебные данные');
  return (await res.json()) as OrderView;
}

export async function fetchOrder(number: string): Promise<OrderView> {
  try {
    return await request<OrderView>(`${API_BASE}/orders/${number}`);
  } catch (err) {
    if (MOCK_ENABLED) return fetchMockOrder();
    throw err;
  }
}

export async function switchDemoScenario(number: string, scenario: Scenario): Promise<OrderView> {
  try {
    return await request<OrderView>(`${API_BASE}/orders/${number}/demo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenario }),
    });
  } catch (err) {
    if (MOCK_ENABLED) {
      const base = await fetchMockOrder();
      return applyMockScenario(base, scenario);
    }
    throw err;
  }
}

/** Прямая ссылка на PDF-счёт (скачивается как файл). */
export function invoiceUrl(number: string): string {
  return `${API_BASE}/orders/${number}/invoice.pdf`;
}
