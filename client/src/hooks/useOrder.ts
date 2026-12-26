import { useCallback, useEffect, useState } from 'react';
import { ORDER_NUMBER, fetchOrder, switchDemoScenario } from '../api';
import type { OrderView, Scenario } from '../types';

export type OrderState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; order: OrderView };

export function useOrder() {
  const [state, setState] = useState<OrderState>({ status: 'loading' });
  const [switching, setSwitching] = useState(false);

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const order = await fetchOrder(ORDER_NUMBER);
      setState({ status: 'ready', order });
    } catch (err) {
      setState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Неизвестная ошибка',
      });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const switchScenario = useCallback(async (scenario: Scenario) => {
    setSwitching(true);
    try {
      const order = await switchDemoScenario(ORDER_NUMBER, scenario);
      setState({ status: 'ready', order });
    } catch (err) {
      // Оставляем текущее состояние; в dev ошибку видно в консоли.
      console.error('Не удалось переключить сценарий', err);
    } finally {
      setSwitching(false);
    }
  }, []);

  return { state, switching, load, switchScenario };
}
