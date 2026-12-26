import type { CSSProperties } from 'react';
import type { OrderView } from '../types';
import { HeroOrder } from './HeroOrder';
import { PayerCard } from './PayerCard';
import { ItemsTable } from './ItemsTable';
import { ItemsMobileCards } from './ItemsMobileCards';
import { SummaryPanel } from './SummaryPanel';
import { EventsTimeline } from './EventsTimeline';
import styles from './OrderContent.module.scss';

// Смещение stagger-появления блоков (60-80 мс на блок).
const step = (i: number): CSSProperties => ({ '--i': i } as CSSProperties);

export function OrderContent({ order }: { order: OrderView }) {
  return (
    <div className={styles.content}>
      <div style={step(0)} className={styles.block}>
        <HeroOrder order={order} />
      </div>

      <div style={step(1)} className={styles.block}>
        <PayerCard payer={order.payer} />
      </div>

      <div style={step(2)} className={styles.block}>
        <div className="desktop-only">
          <ItemsTable items={order.items} processedCount={order.processedCount} totalCount={order.totalCount} />
        </div>
        <div className="mobile-only">
          <ItemsMobileCards items={order.items} processedCount={order.processedCount} totalCount={order.totalCount} />
        </div>
      </div>

      {/* Итог — прямым потомком контента, чтобы position: sticky работал
          (содержащий блок должен быть выше самой панели). */}
      <SummaryPanel order={order} style={step(3)} />

      <div style={step(4)} className={styles.block}>
        <EventsTimeline events={order.events} />
      </div>
    </div>
  );
}
