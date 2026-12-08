import type { ReactNode } from "react";
import guirlanda from "@/assets/natal/guirlanda.asset.json";
import arvore from "@/assets/natal/arvore.asset.json";
import treno from "@/assets/natal/treno.asset.json";
import neve from "@/assets/natal/neve.asset.json";

function Neve() {
  return (
    <div className="natal-nevando" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} className="natal-floco">{i % 3 === 0 ? "❄" : "·"}</span>
      ))}
    </div>
  );
}

/** Decorations occupy their own space, never the charts or capture nodes. */
export function DecoracaoFarol({ children }: { children: ReactNode }) {
  return (
    <div className="natal-farol bg-dhl-yellow">
      <div className="natal-guirlanda" aria-hidden="true">
        <img src={guirlanda.url} alt="" />
      </div>
      <div className="natal-corpo">
        <aside className="natal-lateral natal-esquerda" aria-hidden="true">
          <Neve />
          <img src={arvore.url} alt="" className="natal-arvore" />
        </aside>
        <div className="natal-conteudo">{children}</div>
        <aside className="natal-lateral natal-direita" aria-hidden="true">
          <Neve />
          <img src={treno.url} alt="" className="natal-treno" />
        </aside>
      </div>
      <div className="natal-rodape" aria-hidden="true">
        <Neve />
        <img src={arvore.url} alt="" className="natal-arvore-mobile" />
        <img src={treno.url} alt="" className="natal-treno-mobile" />
        <img src={neve.url} alt="" className="natal-neve-chao" />
      </div>
    </div>
  );
}