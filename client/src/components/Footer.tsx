import styles from './Footer.module.scss';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <span>Учебный прототип · Данные вымышленные</span>
        <span>{new Date().getFullYear()}</span>
      </div>
    </footer>
  );
}
