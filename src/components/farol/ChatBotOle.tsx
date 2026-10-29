import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bot, X, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { topicosQuery, type Topico } from "@/components/farol/TopicosAdm";

type Msg = { de: "bot" | "user"; texto: string };

export function ChatBotOle() {
  const [aberto, setAberto] = useState(false);
  const [iniciado, setIniciado] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [atual, setAtual] = useState<string | null>(null);
  const { data = [] } = useQuery({ ...topicosQuery, enabled: aberto });
  const fim = useRef<HTMLDivElement>(null);
  useEffect(() => { fim.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, atual]);

  const opcoes = data.filter((t) => t.parent_id === atual);

  function iniciar() {
    setIniciado(true);
    setAtual(null);
    setMsgs([{ de: "bot", texto: "Olá! Seja bem-vindo(a)! 👋\nEu sou o L.E.E, o assistente para dúvidas do time LMS.\nSelecione o tópico da sua dúvida abaixo:" }]);
  }

  function escolher(t: Topico) {
    const temSub = data.some((x) => x.parent_id === t.id);
    const resp = t.resposta || (temSub ? "" : "Ainda não há resposta cadastrada para este tópico.");
    const novas: Msg[] = [{ de: "user", texto: t.titulo }];
    if (resp) novas.push({ de: "bot", texto: resp });
    if (temSub) novas.push({ de: "bot", texto: "Selecione um subtópico:" });
    setMsgs((m) => [...m, ...novas]);
    setAtual(temSub ? t.id : null);
    if (!temSub) setMsgs((m) => [...m, { de: "bot", texto: "Posso ajudar com mais alguma coisa? Escolha outro tópico:" }]);
  }

  return (
    <>
      <button
        type="button"
        aria-label="Abrir assistente L.E.E"
        onClick={() => setAberto((v) => !v)}
        className="fixed bottom-4 left-4 z-50 flex size-14 items-center justify-center rounded-full border-2 border-dhl-yellow bg-dhl-red text-dhl-cream shadow-lg transition-transform hover:scale-105"
      >
        {aberto ? <X key="x" className="size-6 animate-in spin-in-90 duration-200" /> : <Bot key="b" className="size-7 animate-in zoom-in-75 duration-200" />}
      </button>
      {aberto && (
        <div className="fixed bottom-20 left-4 z-50 flex origin-bottom-left animate-in fade-in zoom-in-95 slide-in-from-bottom-4 duration-200 ease-out h-[480px] max-h-[70vh] w-[340px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border-2 border-dhl-red bg-dhl-cream shadow-2xl">
          <div className="flex items-center justify-between bg-dhl-red px-3 py-2 text-dhl-cream">
            <div className="flex items-center gap-2 font-extrabold"><Bot className="size-5" /> L.E.E · Assistente LMS</div>
            {iniciado && <button aria-label="Recomeçar" onClick={iniciar}><RotateCcw className="size-4" /></button>}
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3 text-sm">
            {!iniciado ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <Bot className="size-12 text-dhl-red" />
                <p className="text-neutral-700">Tire suas dúvidas com o L.E.E.</p>
                <Button onClick={iniciar}>Iniciar</Button>
              </div>
            ) : (
              <>
                {msgs.map((m, i) => (
                  <div key={i} className={m.de === "bot" ? "flex" : "flex justify-end"}>
                    <p className={`max-w-[85%] rounded-2xl px-3 py-2 whitespace-pre-wrap ${m.de === "bot" ? "bg-white text-neutral-800" : "bg-dhl-red text-dhl-cream"}`}>{m.texto}</p>
                  </div>
                ))}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {opcoes.length === 0 && atual === null && <p className="text-xs text-neutral-600">Nenhum tópico cadastrado ainda.</p>}
                  {opcoes.map((t) => (
                    <button key={t.id} onClick={() => escolher(t)} className="rounded-full border border-dhl-red bg-dhl-yellow px-3 py-1 text-xs font-bold text-dhl-red hover:bg-dhl-red hover:text-dhl-cream">{t.titulo}</button>
                  ))}
                  {atual !== null && (
                    <button onClick={() => { setAtual(null); setMsgs((m) => [...m, { de: "bot", texto: "Selecione o tópico da sua dúvida:" }]); }} className="rounded-full border border-neutral-400 px-3 py-1 text-xs">← Voltar aos tópicos</button>
                  )}
                </div>
                <div ref={fim} />
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
