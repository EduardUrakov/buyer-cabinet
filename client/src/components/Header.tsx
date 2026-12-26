import { Boxes, User } from 'lucide-react';
import type { OrderView, Scenario } from '../types';
import { ScenarioSwitcher } from './ScenarioSwitcher';
import styles from './Header.module.scss';

interface Props {
  order: OrderView | null;
  switching: boolean;
  onScenario: (scenario: Scenario) => void;
}

export function Header({ order, switching, onScenario }: Props) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <a className={styles.brand} href="/" aria-label="Торговая компания — на главную">
          <span className={styles.logo}>
            <Boxes size={20} aria-hidden="true" />
          </span>
          <span className={styles.brandName}>Торговая компания</span>
        </a>

        <div className={styles.orderNo}>
          <span className={styles.orderNoLabel}>Заявка</span>
          <span className={styles.orderNoValue}>№ {order?.number ?? '—'}</span>
        </div>

        <button type="button" className={styles.profileBtn} aria-label="Профиль покупателя" title="Профиль покупателя">
          <User size={18} aria-hidden="true" />
        </button>

        <div className={styles.switcherWrap}>
          <ScenarioSwitcher
            scenarios={order?.demoScenarios ?? []}
            active={order?.demoScenario}
            disabled={switching || !order}
            onChange={onScenario}
          />
        </div>
      </div>
    </header>
  );
}
