import { StoreProvider, useStore } from './state/store';
import { DemoBar } from './components/demo/DemoBar';
import { PublicApp } from './components/public/PublicApp';
import { InternalApp } from './components/internal/InternalApp';
import { CheckCircle2 } from 'lucide-react';

function Shell() {
  const { nav, toast } = useStore();
  return (
    <div className="min-h-screen flex flex-col">
      <DemoBar />
      {nav.mode === 'public' ? <PublicApp /> : <InternalApp />}
      {toast && (
        <div
          role="status"
          className="anim-rise fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink-950 px-4 py-2.5 text-[13px] font-medium text-white shadow-[var(--shadow-float)]"
        >
          <CheckCircle2 className="h-4 w-4 text-[#6fd39b]" aria-hidden="true" />
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
