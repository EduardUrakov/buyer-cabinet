import { ArrowRight } from 'lucide-react';
import type { OrderItem } from '../types';
import { qty, rubLine } from '../format';
import styles from './ItemsTable.module.scss';

interface Props {
  items: OrderItem[];
  processedCount: number;
  totalCount: number;
}

export function ItemsTable({ items, processedCount, totalCount }: Props) {
  return (
    <section className={styles.section} aria-label="Позиции заявки">
      <div className={styles.head}>
        <h2 className={styles.title}>Позиции</h2>
        <span className={styles.counter}>
          Подобрано {processedCount} из {totalCount}
        </span>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={styles.num}>№</th>
              <th scope="col">Вы запросили</th>
              <th scope="col" className={styles.linkCol}>
                <span className="sr-only">Связка</span>
              </th>
              <th scope="col">Предложение поставщика</th>
              <th scope="col" className={styles.num}>Кол-во</th>
              <th scope="col" className={styles.num}>Цена</th>
              <th scope="col" className={styles.num}>Сумма</th>
              <th scope="col">Отгрузка</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const pending = item.status === 'pending';
              return (
                <tr key={item.id} className={pending ? styles.pendingRow : undefined}>
                  <td className={styles.num}>{item.positionNo}</td>
                  <td className={styles.name}>{item.clientName}</td>
                  <td className={styles.linkCol} aria-hidden="true">
                    <ArrowRight size={15} className={styles.arrow} />
                  </td>
                  <td className={styles.supplier}>
                    {pending ? (
                      <>
                        <span className={styles.badge}>В подборе</span>
                        <span className={styles.matching}>Подбираем…</span>
                      </>
                    ) : (
                      <>
                        <span className={styles.supplierName}>{item.supplierName}</span>
                        {item.supplierSku && <span className={styles.sku}>{item.supplierSku}</span>}
                      </>
                    )}
                  </td>
                  <td className={styles.num}>
                    {qty(item.quantity)} × {item.unit}
                  </td>
                  <td className={styles.num}>{rubLine(item.unitPriceKopecks)}</td>
                  <td className={styles.numStrong}>{rubLine(item.lineTotalKopecks)}</td>
                  <td className={styles.eta}>{item.shippingEta ?? '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
