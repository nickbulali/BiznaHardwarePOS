import { useEffect, useState } from 'react';
import { branchHealthSchema, type BranchHealth } from '@bizna/contracts';

const BRANCH_SERVER_URL = import.meta.env['VITE_BRANCH_SERVER_URL'] ?? 'http://127.0.0.1:3100';
const POLL_MS = 5_000;

export type BranchHealthState =
  { kind: 'loading' } | { kind: 'unreachable' } | { kind: 'ok'; health: BranchHealth };

/** Polls the branch server's `/health`. WebSocket push replaces polling in Phase 2. */
export function useBranchHealth(): BranchHealthState {
  const [state, setState] = useState<BranchHealthState>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const response = await fetch(`${BRANCH_SERVER_URL}/health`);
        const health = branchHealthSchema.parse(await response.json());
        if (!cancelled) setState({ kind: 'ok', health });
      } catch {
        if (!cancelled) setState({ kind: 'unreachable' });
      }
    };
    void check();
    const timer = setInterval(() => void check(), POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return state;
}
