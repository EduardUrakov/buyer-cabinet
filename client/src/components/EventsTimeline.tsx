import type { OrderEvent } from '../types';
import { eventDate } from '../format';
import styles from './EventsTimeline.module.scss';

export function EventsTimeline({ events }: { events: OrderEvent[] }) {
  return (
    <section className={styles.card} aria-label="Лента событий">
      <h2 className={styles.title}>События</h2>

      <ol className={styles.list}>
        {events.map((event) => (
          <li key={event.key} className={styles.item}>
            <span className={styles.dot} aria-hidden="true" />
            <div className={styles.body}>
              <div className={styles.head}>
                <span className={styles.eventTitle}>{event.title}</span>
                <time className={styles.date} dateTime={event.at}>
                  {eventDate(event.at)}
                </time>
              </div>
              <p className={styles.text}>{event.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
