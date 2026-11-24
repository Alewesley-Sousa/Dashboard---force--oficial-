import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { AtivosPage } from '@/features/ativos/pages/AtivosPage';
import { SubAtivosPage } from '@/features/sub-ativos/pages/SubAtivosPage';
import { PneusPage } from '@/features/pneus/pages/PneusPage';
import { EventosPage } from '@/features/eventos/pages/EventosPage';
import { ImportarPage } from '@/features/imports/pages/ImportarPage';
import { AlertasPage } from '@/features/alertas/pages/AlertasPage';
import { SincronizacaoPage } from '@/features/sincronizacao/pages/SincronizacaoPage';
import { LixeiraPage } from '@/features/lixeira/pages/LixeiraPage';
import { ConfiguracoesPage } from '@/features/configuracoes/pages/ConfiguracoesPage';

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell><DashboardPage /></AppShell>,
  },
  { path: '/ativos', element: <AppShell><AtivosPage /></AppShell> },
  { path: '/sub-ativos', element: <AppShell><SubAtivosPage /></AppShell> },
  { path: '/pneus', element: <AppShell><PneusPage /></AppShell> },
  { path: '/eventos', element: <AppShell><EventosPage /></AppShell> },
  { path: '/importar', element: <AppShell><ImportarPage /></AppShell> },
  { path: '/alertas', element: <AppShell><AlertasPage /></AppShell> },
  { path: '/sincronizacao', element: <AppShell><SincronizacaoPage /></AppShell> },
  { path: '/lixeira', element: <AppShell><LixeiraPage /></AppShell> },
  { path: '/configuracoes', element: <AppShell><ConfiguracoesPage /></AppShell> },
]);

export function Router() {
  return <RouterProvider router={router} />;
}