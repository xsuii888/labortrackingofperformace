import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useLocation,
  useNavigate,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { FiltrosProvider } from "../lib/farol-data";
import { Toaster } from "../components/ui/sonner";
import { useSessao } from "../lib/auth";


function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Farol de Lançamentos Diário | Operação DHL" },
      { name: "description", content: "Painel diário de aderência dos lançamentos ISTART, PAUSA, LUNCH e IEND por filial, região e turno." },
      
      { property: "og:title", content: "Farol de Lançamentos Diário | Operação DHL" },
      { property: "og:description", content: "Painel diário de aderência dos lançamentos ISTART, PAUSA, LUNCH e IEND por filial, região e turno." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Lovable" },
      { name: "twitter:title", content: "Farol de Lançamentos Diário | Operação DHL" },
      { name: "twitter:description", content: "Painel diário de aderência dos lançamentos ISTART, PAUSA, LUNCH e IEND por filial, região e turno." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/69a2eda5-bada-4d45-a967-9321199b9616/id-preview-458569ac--173cc2e9-cc08-4c14-8a93-8adc61a7c5ea.lovable.app-1785940529924.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/69a2eda5-bada-4d45-a967-9321199b9616/id-preview-458569ac--173cc2e9-cc08-4c14-8a93-8adc61a7c5ea.lovable.app-1785940529924.png" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <FiltrosProvider>
        <AuthGate />
      </FiltrosProvider>
      <Toaster position="top-right" richColors />
    </QueryClientProvider>
  );
}

function AuthGate() {
  const navigate = useNavigate();
  const location = useLocation();
  const { sessao, isLoading } = useSessao();
  const naTelaDeLogin = location.pathname === "/auth";
  const acessoLiberado = sessao.perfil?.status_acesso === "aprovado";

  useEffect(() => {
    if (isLoading) return;

    if (!sessao.userId && !naTelaDeLogin) {
      void navigate({ to: "/auth", replace: true });
      return;
    }

    if (sessao.userId && !acessoLiberado && !naTelaDeLogin) {
      void navigate({ to: "/auth", replace: true });
    }
  }, [acessoLiberado, isLoading, naTelaDeLogin, navigate, sessao.userId]);

  if (isLoading || (!naTelaDeLogin && (!sessao.userId || !acessoLiberado))) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-dhl-yellow">
        <p className="text-sm font-bold text-dhl-red uppercase">Verificando acesso…</p>
      </main>
    );
  }

  return <Outlet />;
}

