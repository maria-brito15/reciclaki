// src/app/providers.tsx
'use client';

import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@/components/ui/toast';
import { ehApiErro } from '@/lib/fetcher';

function criarQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Tenta mesmo sem internet: o service worker responde com a última cópia.
        networkMode: 'offlineFirst',
        refetchOnWindowFocus: false,
        retry: (tentativas, e) => !(ehApiErro(e) && e.status < 500) && tentativas < 2,
      },
    },
  });
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(criarQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}
