import type { OrderView } from '../types';
import { date } from '../format';
import { StatusStepper } from './StatusStepper';
import { PaymentBadge } from './PaymentBadge';
import styles from './HeroOrder.module.scss';

export function HeroOrder({ order }: { order: OrderView }) {
  const createdAt = order.timeline.find((s) => s.key === 'received')?.at ?? null;

  return (
    <section className={styles.hero} aria-label="Заявка">
      <div className={styles.top}>
        <h1 className={styles.title}>
          Заявка <span className={styles.titleNo}>№ {order.number}</span>
        </h1>
        <div className={styles.meta}>
          <span className={styles.metaLabel}>Создана</span>
          <time className={styles.metaDate} dateTime={createdAt ?? undefined}>
            {date(createdAt)}
          </time>
        </div>
      </div>

      <StatusStepper steps={order.timeline} />

      <div className={styles.paymentRow}>
        <span className={styles.paymentLabel}>Оплата</span>
        <PaymentBadge status={order.paymentStatus} />
      </div>
    </section>
  );
}
