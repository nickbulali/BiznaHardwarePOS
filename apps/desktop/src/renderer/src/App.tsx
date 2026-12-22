import { SyncStatusBar } from './SyncStatusBar';

export function App() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <main className="flex flex-1 flex-col items-center justify-center gap-2 p-8">
        <h1 className="text-2xl font-semibold">Bizna Hardware POS</h1>
        <p className="text-slate-600">Till skeleton. PIN login and selling arrive in Phase 2.</p>
      </main>
      <SyncStatusBar />
    </div>
  );
}
