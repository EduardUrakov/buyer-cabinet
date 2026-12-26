import { useEffect, useState } from 'react';
import styles from './Footer.module.scss';

interface Health {
  db: 'connected' | 'demo' | 'unavailable';
}

// Живой статус бэкенда прямо в футере: доказательство, что это не статика,
// а работающий API с реальной БД (или честный demo-режим).
export function Footer() {
  const [health, setHealth] = useState<Health | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch('/api/health')
      .then((r) => r.json())
      .then((j: Health) => { if (alive) setHealth(j); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, []);

  const label = failed
    ? 'API недоступен'
    : !health
      ? 'API: …'
      : health.db === 'connected'
        ? 'API: ok · БД: PostgreSQL'
        : health.db === 'demo'
          ? 'API: ok · режим demo (без БД)'
          : 'API: ok · БД недоступна';

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <span>Учебный прототип · Данные вымышленные</span>
        <a
          className={styles.health}
          href="/api/health"
          target="_blank"
          rel="noreferrer"
          title="Открыть /api/health — проверьте сами"
        >
          <span
            className={`${styles.dot} ${failed ? styles.dotBad : styles.dotOk}`}
            aria-hidden="true"
          />
          {label}
        </a>
        <span>{new Date().getFullYear()}</span>
      </div>
    </footer>
  );
}
