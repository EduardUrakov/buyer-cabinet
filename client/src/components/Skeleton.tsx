import styles from './Skeleton.module.scss';

export function Skeleton() {
  return (
    <div className={styles.skeleton} aria-hidden="true">
      <div className={styles.hero} />
      <div className={styles.payer} />
      <div className={styles.table} />
      <div className={styles.summary} />
    </div>
  );
}
