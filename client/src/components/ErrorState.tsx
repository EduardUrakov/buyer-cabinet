import { CircleExclamationPoint, RefreshCw } from 'lucide-react';
import styles from './ErrorState.module.scss';

interface Props {
  message: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: Props) {
  return (
    <div className={styles.error} role="alert">
      <CircleExclamationPoint size={32} className={styles.icon} aria-hidden="true" />
      <h2 className={styles.title}>Не удалось загрузить заявку</h2>
      <p className={styles.message}>{message}</p>
      <button type="button" className={styles.retry} onClick={onRetry}>
        <RefreshCw size={16} aria-hidden="true" />
        Повторить
      </button>
    </div>
  );
}
