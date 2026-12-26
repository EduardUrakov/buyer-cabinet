import type { CSSProperties } from 'react';
import { Download, Mail } from 'lucide-react';
import type { OrderView } from '../types';
import { rub } from '../format';
import { invoiceUrl } from '../api';
import styles from './SummaryPanel.module.scss';

interface Props {
  order: OrderView;
  style?: CSSProperties;
}

export function SummaryPanel({ order, style }: Props) {
  const pendingNos = order.items.filter((i) => i.status === 'pending').map((i) => i.positionNo);
  const note = pendingNos.length
    ? `Итог по ${order.processedCount} оценённым позициям. После подбора позиции №${pendingNos.join(', №')} сумма может измениться — мы перевыставим счёт.`
    : `Итог по ${order.processedCount} позициям. Сумма зафиксирована.`;

  const disabled = !order.invoice.available;
  const mailto = `mailto:manager@example.com?subject=${encodeURIComponent(`Вопрос по заявке № ${order.number}`)}`;

  return (
    <aside className={styles.summary} style={style} aria-label="Итог заявки">
      <div className={styles.left}>
        <div className={styles.totalRow}>
          <span className={styles.totalLabel}>Итого:</span>
          <span className={styles.total}>{rub(order.totalKopecks)}</span>
        </div>
        <p className={styles.note}>{note}</p>
      </div>

      <div className={styles.actions}>
        <a
          className={disabled ? `${styles.primary} ${styles.disabled}` : styles.primary}
          href={invoiceUrl(order.number)}
          download
          aria-disabled={disabled}
          onClick={disabled ? (e) => e.preventDefault() : undefined}
        >
          <Download size={18} aria-hidden="true" />
          <span className={styles.primaryText}>Скачать счёт PDF</span>
          {!order.invoice.final && <span className={styles.draft}>Предварительный</span>}
        </a>

        <a className={styles.secondary} href={mailto}>
          <Mail size={18} aria-hidden="true" />
          Задать вопрос менеджеру
        </a>
      </div>
    </aside>
  );
}
