/** Palavras da operação caindo lentamente ao fundo, com baixa opacidade. */
const PALAVRAS = ["OMS", "LMS", "E.E"];

const ITENS = Array.from({ length: 12 }, (_, i) => ({
  texto: PALAVRAS[i % PALAVRAS.length],
  left: `${(i * 8.3 + (i % 3) * 4) % 96}%`,
  duracao: `${18 + (i % 5) * 6}s`,
  atraso: `${-(i * 3.5)}s`,
  tamanho: `${2 + (i % 4) * 0.9}rem`,
}));

export function FundoPalavras() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {ITENS.map((it, i) => (
        <span
          key={i}
          className="farol-cair absolute top-0 font-black tracking-tight text-dhl-red/10 select-none italic"
          style={{
            left: it.left,
            fontSize: it.tamanho,
            animationDuration: it.duracao,
            animationDelay: it.atraso,
          }}
        >
          {it.texto}
        </span>
      ))}
    </div>
  );
}
