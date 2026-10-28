import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { AtivosPage } from '@/features/ativos/pages/AtivosPage';
import { SubAtivosPage } from '@/features/sub-ativos/pages/SubAtivosPage';
import { PneusPage } from '@/features/pneus/pages/PneusPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';

const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <AppShell>
        <DashboardPage />
      </AppShell>
    ),
  },
  {
    path: '/ativos',
    element: <AppShell><AtivosPage /></AppShell>,
  },
  {
    path: '/sub-ativos',
    element: <AppShell><SubAtivosPage /></AppShell>,
  },
  {
    path: '/pneus',
    element: <AppShell><PneusPage /></AppShell>,
  },
  {
    path: '/eventos',
    element: <AppShell><PlaceholderPage titulo="Eventos" /></AppShell>,
  },
  {
    path: '/lixeira',
    element: <AppShell><PlaceholderPage titulo="Lixeira" /></AppShell>,
  },
  {
    path: '/importar',
    element: <AppShell><PlaceholderPage titulo="Importar" /></AppShell>,
  },
]);

export function Router() {
  return <RouterProvider router={router} />;
}