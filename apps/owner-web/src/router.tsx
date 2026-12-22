import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  redirect,
} from '@tanstack/react-router';
import { supabase } from './lib/supabase';
import { HomePage } from './routes/home';
import { LoginPage } from './routes/login';

async function currentSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

const rootRoute = createRootRoute({ component: Outlet });

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  beforeLoad: async () => {
    if (await currentSession()) throw redirect({ to: '/' });
  },
  component: LoginPage,
});

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: async () => {
    const session = await currentSession();
    if (!session) throw redirect({ to: '/login' });
    return { session };
  },
  component: HomePage,
});

export const router = createRouter({ routeTree: rootRoute.addChildren([loginRoute, homeRoute]) });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
