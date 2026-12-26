import type { Scenario } from '../types';
import styles from './ScenarioSwitcher.module.scss';

const LABELS: Record<Scenario, string> = {
  matching: 'Подбор',
  quoted: 'Счёт готов',
  paid: 'Оплачен',
  shipped: 'Отгружен',
};

interface Props {
  scenarios: Scenario[];
  active: Scenario | undefined;
  disabled: boolean;
  onChange: (scenario: Scenario) => void;
}

export function ScenarioSwitcher({ scenarios, active, disabled, onChange }: Props) {
  if (scenarios.length === 0) return null;

  return (
    <div className={styles.switcher} role="group" aria-label="Демо-сценарий заявки">
      <span className={styles.label}>Демо:</span>
      {scenarios.map((scenario) => (
        <button
          key={scenario}
          type="button"
          className={active === scenario ? `${styles.btn} ${styles.active}` : styles.btn}
          aria-pressed={active === scenario}
          disabled={disabled}
          onClick={() => onChange(scenario)}
        >
          {LABELS[scenario]}
        </button>
      ))}
    </div>
  );
}
