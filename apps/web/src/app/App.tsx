import { Providers } from './providers';
import { Router } from './router';
import { RequerLogin } from '@/features/auth/components/RequerLogin';

export function App() {
  return (
    <Providers>
      <RequerLogin>
        <Router />
      </RequerLogin>
    </Providers>
  );
}