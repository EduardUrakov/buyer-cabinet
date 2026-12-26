import { CircleCheck, Clock } from 'lucide-react';
import type { PaymentStatus } from '../types';
import styles from './PaymentBadge.module.scss';

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const paid = status === 'paid';
  const Icon = paid ? CircleCheck : Clock;

  return (
    <span className={paid ? `${styles.badge} ${styles.paid}` : `${styles.badge} ${styles.unpaid}`}>
      <Icon size={14} aria-hidden="true" />
      {paid ? 'Оплачено' : 'Ожидает оплаты'}
    </span>
  );
}
