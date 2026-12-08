import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, RenderOptions } from "@testing-library/react-native";
import { HeroUINativeProvider } from "heroui-native";
import { ReactElement, ReactNode } from "react";

/** A query client for one test: no retries and no cache between tests, so failures show up at once. */
export function createTestQueryClient() {
  return new QueryClient({ defaultOptions: { mutations: { retry: false }, queries: { gcTime: Infinity, retry: false } } });
}

/**
 * Renders with the providers the app wraps every screen in (`App.tsx`), so components behave as in the app.
 * Pass `queryClient` to inspect or seed the cache.
 */
export function renderWithProviders(ui: ReactElement, { queryClient = createTestQueryClient(), ...options }: RenderOptions & { queryClient?: QueryClient } = {}) {
  function Providers({ children }: { children: ReactNode }) {
    return (
      <HeroUINativeProvider config={{ devInfo: { stylingPrinciples: false } }}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </HeroUINativeProvider>
    );
  }

  return { queryClient, ...render(ui, { wrapper: Providers, ...options }) };
}
