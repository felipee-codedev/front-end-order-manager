import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Navigate, Route, Routes } from 'react-router-dom';
import { onUnauthorized } from './api/client';
import { LoginPage } from './pages/login/LoginPage';
import { PedidosPage } from './pages/pedidos/PedidosPage';
import { ProdutosPage } from './pages/produtos/ProdutosPage';
import { RevendedoresPage } from './pages/revendedores/RevendedoresPage';
import { AppLayout, PRODUCTS_PATH, RESELLERS_PATH } from './routes/AppLayout';
import { RequireAuth } from './routes/RequireAuth';
import { HOME_PATH, LOGIN_PATH } from './routes/safeNextPath';
import { expireSession } from './session/session';

export function createQueryClient(): QueryClient {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
  });
  onUnauthorized(() => expireSession(queryClient));
  return queryClient;
}

export function App({ queryClient }: { queryClient: QueryClient }) {
  return (
    <QueryClientProvider client={queryClient}>
      <Routes>
        <Route path={LOGIN_PATH} element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path={HOME_PATH} element={<PedidosPage />} />
            <Route path={RESELLERS_PATH} element={<RevendedoresPage />} />
            <Route path={PRODUCTS_PATH} element={<ProdutosPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to={HOME_PATH} replace />} />
      </Routes>
    </QueryClientProvider>
  );
}
