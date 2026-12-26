import type { OrderItem } from '../types';
import { qty, rubLine } from '../format';
import styles from './ItemsMobileCards.module.scss';

interface Props {
  items: OrderItem[];
  processedCount: number;
  totalCount: number;
}

export function ItemsMobileCards({ items, processedCount, totalCount }: Props) {
  return (
    <section className={styles.section} aria-label="Позиции заявки">
      <div className={styles.head}>
        <h2 className={styles.title}>Позиции</h2>
        <span className={styles.counter}>
          Подобрано {processedCount} из {totalCount}
        </span>
      </div>

      <ul className={styles.list}>
        {items.map((item) => {
          const pending = item.status === 'pending';
          return (
            <li key={item.id} className={pending ? `${styles.card} ${styles.pending}` : styles.card}>
              <div className={styles.cardHead}>
                <span className={styles.pos}>№ {item.positionNo}</span>
                {pending && <span className={styles.badge}>В подборе</span>}
              </div>

              <div className={styles.row}>
                <span className={styles.term}>Вы запросили</span>
                <span className={styles.value}>{item.clientName}</span>
              </div>

              <div className={styles.row}>
                <span className={styles.term}>Предложение поставщика</span>
                <span className={styles.value}>
                  {pending ? (
                    <span className={styles.matching}>Подбираем…</span>
                  ) : (
                    <>
                      {item.supplierName}
                      {item.supplierSku && <span className={styles.sku}>{item.supplierSku}</span>}
                    </>
                  )}
                </span>
              </div>

              <div className={styles.row}>
                <span className={styles.term}>Кол-во</span>
                <span className={styles.value}>
                  {qty(item.quantity)} × {item.unit}
                </span>
              </div>

              <div className={styles.row}>
                <span className={styles.term}>Цена</span>
                <span className={styles.value}>{rubLine(item.unitPriceKopecks)}</span>
              </div>

              <div className={styles.row}>
                <span className={styles.term}>Сумма</span>
                <span className={styles.valueStrong}>{rubLine(item.lineTotalKopecks)}</span>
              </div>

              <div className={styles.row}>
                <span className={styles.term}>Отгрузка</span>
                <span className={styles.value}>{item.shippingEta ?? '—'}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
