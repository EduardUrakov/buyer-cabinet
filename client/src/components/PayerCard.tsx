import { Building } from 'lucide-react';
import type { Payer } from '../types';
import styles from './PayerCard.module.scss';

export function PayerCard({ payer }: { payer: Payer }) {
  return (
    <section className={styles.card} aria-label="Плательщик">
      <div className={styles.head}>
        <Building size={18} aria-hidden="true" />
        <h2 className={styles.title}>Плательщик</h2>
        {payer.isFictional && <span className={styles.fictional}>учебные реквизиты</span>}
      </div>

      <p className={styles.name}>{payer.name}</p>

      <dl className={styles.grid}>
        <div className={styles.field}>
          <dt className={styles.term}>ИНН / КПП</dt>
          <dd className={styles.desc}>
            {payer.inn} / {payer.kpp}
          </dd>
        </div>
        <div className={styles.field}>
          <dt className={styles.term}>Адрес</dt>
          <dd className={styles.desc}>{payer.address}</dd>
        </div>
        <div className={styles.field}>
          <dt className={styles.term}>Email</dt>
          <dd className={styles.desc}>
            <a className={styles.link} href={`mailto:${payer.email}`}>
              {payer.email}
            </a>
          </dd>
        </div>
      </dl>
    </section>
  );
}
