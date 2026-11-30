"use client";

import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { useEffect, useState, type ReactNode } from "react";
import { registerTodoMutations } from "@/components/todos/TodoList.data";
import { ApiError } from "@/lib/api";

// How long data and queued offline changes are kept on the device.
const CACHE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
// Bump when the shape of cached data changes, to discard old caches.
const CACHE_BUSTER = "1";

function makeQueryClient() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * 1000,
        gcTime: CACHE_MAX_AGE,
        retry: (failures, error) => !(error instanceof ApiError && error.status < 500) && failures < 3,
      },
      mutations: {
        gcTime: CACHE_MAX_AGE,
        // Retry network failures (they pause while offline), never API errors.
        retry: (failures, error) => !(error instanceof ApiError) && failures < 3,
      },
    },
  });
  registerTodoMutations(queryClient);
  return queryClient;
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(makeQueryClient);
  const [persister] = useState(() =>
    createSyncStoragePersister({
      storage: typeof window === "undefined" ? undefined : window.localStorage,
      key: "todos-cache",
    }),
  );

  useEffect(() => {
    // Caches the app shell so it opens offline. Dev is skipped: it would serve stale bundles.
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch((error) => console.error("Service worker", error));
    }
  }, []);

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister, maxAge: CACHE_MAX_AGE, buster: CACHE_BUSTER }}
      onSuccess={async () => {
        // Send changes queued in an earlier visit, then refresh from the server.
        await queryClient.resumePausedMutations();
        await queryClient.invalidateQueries();
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
