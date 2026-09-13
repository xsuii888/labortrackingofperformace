import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import hubImg from "@/assets/hub-dhl.png.asset.json";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MapaBrasil } from "@/components/hub/MapaBrasil";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Operational Performance Hub | DHL Supply Chain" },
      {
        name: "description",
        content:
          "Hub operacional DHL Supply Chain: Farol de Lançamentos, Farol de Cultura, Process Confirmation e Span of Control.",
      },
      { property: "og:title", content: "Operational Performance Hub | DHL Supply Chain" },
      {
        property: "og:description",
        content: "Portal de acesso aos painéis de performance operacional da DHL Supply Chain.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Hub,
});

/** Áreas clicáveis posicionadas sobre a arte oficial do hub (base 1920x1080). */
type Area = {
  id: string;
  rotulo: string;
  left: string;
  top: string;
  width: string;
  height: string;
  raio: string;
  acao: "farol" | "span" | "dev" | "adm" | "mapa" | "cultura" | "link";
  url?: string;
};

const AREAS: Area[] = [
  {
    id: "lancamentos",
    rotulo: "Farol de Lançamentos",
    left: "16.66%",
    top: "24.07%",
    width: "27.5%",
    height: "25.65%",
    raio: "1.6rem",
    acao: "farol",
  },
  {
    id: "cultura",
    rotulo: "Farol de Cultura",
    left: "46.04%",
    top: "24.07%",
    width: "27.6%",
    height: "25.65%",
    raio: "1.6rem",
    acao: "cultura",
  },
  {
    id: "process",
    rotulo: "Process Confirmation",
    left: "16.66%",
    top: "57.4%",
    width: "27.5%",
    height: "25.65%",
    raio: "1.6rem",
    acao: "link",
    url: "https://app.powerbi.com/singleSignOn?experience=power-bi&ru=https%3A%2F%2Fapp.powerbi.com%2Fgroups%2Ff414eca4-056a-4b94-8543-4dfe17791060%2Freports%2Fc17643c8-ee0a-4bcc-9e0a-e6e88c7d1b50%2Fbc7f4cdbd4f416345f50%3Fexperience%3Dpower-bi%26noSignUpCheck%3D1",
  },
  {
    id: "span",
    rotulo: "Span of Control",
    left: "46.04%",
    top: "57.4%",
    width: "27.6%",
    height: "25.65%",
    raio: "1.6rem",
    acao: "span",
  },
  {
    id: "relatorios",
    rotulo: "Relatórios",
    left: "82.3%",
    top: "93.4%",
    width: "3.1%",
    height: "5.5%",
    raio: "9999px",
    acao: "dev",
  },
  {
    id: "adm",
    rotulo: "ADM",
    left: "87.15%",
    top: "93.4%",
    width: "3.1%",
    height: "5.5%",
    raio: "9999px",
    acao: "adm",
  },
  {
    id: "info",
    rotulo: "Informações",
    left: "92.1%",
    top: "93.4%",
    width: "3.1%",
    height: "5.5%",
    raio: "9999px",
    acao: "dev",
  },
  {
    id: "global",
    rotulo: "Global",
    left: "96.95%",
    top: "93.4%",
    width: "3.1%",
    height: "5.5%",
    raio: "9999px",
    acao: "mapa",
  },
];

function Hub() {
  const navigate = useNavigate();
  const [pinAberto, setPinAberto] = useState(false);
  const [mapaAberto, setMapaAberto] = useState(false);
  const [pin, setPin] = useState("");

  function abrir(a: Area) {
    if (a.acao === "farol") return void navigate({ to: "/farol" });
    if (a.acao === "cultura") return void navigate({ to: "/pdpc", search: { base: "PD" } });
    if (a.acao === "span") return void navigate({ to: "/span" });
    if (a.acao === "mapa") return setMapaAberto(true);
    if (a.acao === "link" && a.url) return void window.open(a.url, "_blank", "noopener,noreferrer");
    if (a.acao === "adm") {
      setPin("");
      return setPinAberto(true);
    }
    toast.info(`${a.rotulo} está em desenvolvimento`);
  }

  function confirmarPin() {
    if (pin.trim() === "1978") {
      setPinAberto(false);
      navigate({ to: "/adm" });
    } else {
      toast.error("PIN incorreto");
    }
  }

  return (
    <main className="w-full">
      <h1 className="sr-only">Operational Performance Hub — DHL Supply Chain</h1>
      <div className="relative w-full" style={{ aspectRatio: "1920 / 1080" }}>
        <img
          src={hubImg.url}
          alt="Operational Performance Hub da DHL Supply Chain com os painéis Farol de Lançamentos, Farol de Cultura, Process Confirmation e Span of Control"
          className="absolute inset-0 size-full object-cover"
        />

        {AREAS.map((a) => {
          const l = parseFloat(a.left);
          const t = parseFloat(a.top);
          const w = parseFloat(a.width);
          const h = parseFloat(a.height);
          return (
            <button
              key={a.id}
              type="button"
              aria-label={a.rotulo}
              onClick={() => abrir(a)}
              style={{
                left: a.left,
                top: a.top,
                width: a.width,
                height: a.height,
                borderRadius: a.raio,
                // Recorte da própria arte, para o item "crescer" no hover.
                backgroundImage: `url(${hubImg.url})`,
                backgroundSize: `${(100 / w) * 100}% ${(100 / h) * 100}%`,
                backgroundPosition: `${Math.min(100, (l / (100 - w)) * 100)}% ${Math.min(100, (t / (100 - h)) * 100)}%`,
              }}
              className="absolute cursor-pointer bg-transparent transition-transform duration-300 ease-out hover:scale-110 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none active:scale-105"
            />
          );
        })}

      </div>

      <Dialog open={pinAberto} onOpenChange={setPinAberto}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>Acesso ADM</DialogTitle>
            <DialogDescription>Informe o PIN para abrir o módulo administrativo.</DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            type="password"
            inputMode="numeric"
            placeholder="PIN"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && confirmarPin()}
          />
          <Button onClick={confirmarPin}>Entrar</Button>
        </DialogContent>
      </Dialog>

      <Dialog open={mapaAberto} onOpenChange={setMapaAberto}>
        <DialogContent className="max-w-3xl border-white/10 bg-[#0a0e17] text-white">
          <DialogHeader>
            <DialogTitle className="text-dhl-yellow">Filiais DHL no Brasil</DialogTitle>
            <DialogDescription className="text-white/60">
              Passe o mouse sobre um estado para ampliar e ver a aderência das filiais.
            </DialogDescription>
          </DialogHeader>
          <MapaBrasil />
        </DialogContent>
      </Dialog>

    </main>
  );
}
