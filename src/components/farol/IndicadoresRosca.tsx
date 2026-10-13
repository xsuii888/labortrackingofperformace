import { fmtPct } from "@/lib/farol";
import type { IndicadoresLancamentos } from "@/lib/indicadores-lancamentos";

/** Quatro indicadores no mesmo quadro da rosca, com base nos esperados. */
export function IndicadoresRosca({ dados }: { dados: IndicadoresLancamentos }) {
  const itens = [
    { nome: "Esperados", quantidade: dados.esperados, cor: "text-foreground", percentual: false },
    { nome: "Saudáveis", quantidade: dados.saudaveis, cor: "text-dhl-green", percentual: true },
    { nome: "Fora do tempo", quantidade: dados.foraDoTempo, cor: "text-foreground", percentual: true },
    { nome: "Pendentes", quantidade: dados.pendentes, cor: "text-dhl-red", percentual: true },
  ];
  return (
    <dl className="flex min-w-0 flex-col gap-2 text-[11px] leading-tight">
      {itens.map((item) => (
        <div key={item.nome}>
          <dt className="text-foreground">{item.nome}</dt>
          <dd className={`mt-0.5 font-extrabold tabular-nums ${item.cor}`}>
            {item.quantidade}
            {item.percentual && ` (${fmtPct(dados.esperados ? item.quantidade / dados.esperados : 0)})`}
          </dd>
        </div>
      ))}
    </dl>
  );
}