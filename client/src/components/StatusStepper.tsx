import { Check } from 'lucide-react';
import type { TimelineStep } from '../types';
import styles from './StatusStepper.module.scss';

export function StatusStepper({ steps }: { steps: TimelineStep[] }) {
  // Заполнение линии прогресса по числу завершённых шагов.
  const doneCount = steps.filter((s) => s.done).length;
  const progress = Math.min(100, (doneCount / (steps.length - 1)) * 100);

  return (
    <div className={styles.stepper}>
      <div className={styles.track} aria-hidden="true">
        <div className={styles.fill} style={{ transform: `scaleX(${progress / 100})` }} />
      </div>

      <ol className={styles.list} aria-label="Статус обработки заявки">
        {steps.map((step) => (
          <li
            key={step.key}
            className={[
              styles.item,
              step.done ? styles.done : '',
              step.current ? styles.current : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-current={step.current ? 'step' : undefined}
          >
            <span className={styles.marker} aria-hidden="true">
              {step.done ? <Check size={13} strokeWidth={3} /> : <span className={styles.dot} />}
            </span>
            <span className={styles.label}>{step.label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
