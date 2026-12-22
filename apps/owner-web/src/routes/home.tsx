import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { Button } from '@bizna/ui';
import { supabase } from '../lib/supabase';

const route = getRouteApi('/');

export function HomePage() {
  const { session } = route.useRouteContext();
  const navigate = useNavigate();

  const signOut = async () => {
    await supabase.auth.signOut();
    await navigate({ to: '/login' });
  };

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-8">
      <h1 className="text-2xl font-semibold text-slate-900">Bizna Hardware POS</h1>
      <p className="text-slate-600">
        Signed in as {session.user.email}. Back office arrives in Phase 1.
      </p>
      <Button variant="secondary" onClick={() => void signOut()}>
        Sign out
      </Button>
    </main>
  );
}
