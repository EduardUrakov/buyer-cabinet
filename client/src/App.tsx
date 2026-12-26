import { lazy, Suspense } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Skeleton } from './components/Skeleton';
import { ErrorState } from './components/ErrorState';
import { OrderContent } from './components/OrderContent';
import { useOrder } from './hooks/useOrder';
import styles from './App.module.scss';

// three.js фон грузим лениво (отдельный чанк). Сам компонент рендерится только на десктопе.
const GlassBackground = lazy(() => import('./three/GlassBackground'));

export default function App() {
  const { state, switching, load, switchScenario } = useOrder();

  return (
    <>
      <div className="app-bg" aria-hidden="true">
        <div className="app-bg__blob app-bg__blob--violet" />
        <div className="app-bg__blob app-bg__blob--blue" />
        <div className="app-bg__blob app-bg__blob--cyan" />
      </div>

      <Suspense fallback={null}>
        <GlassBackground />
      </Suspense>

      <Header order={state.status === 'ready' ? state.order : null} switching={switching} onScenario={switchScenario} />

      <main className={styles.main}>
        <div className="container">
          {state.status === 'loading' && <Skeleton />}
          {state.status === 'error' && <ErrorState message={state.message} onRetry={load} />}
          {state.status === 'ready' && <OrderContent order={state.order} />}
        </div>
      </main>

      <Footer />
    </>
  );
}
