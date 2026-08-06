import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/farol/Layout";
import { CartaoImportacao } from "@/components/farol/CartaoImportacao";
import { ComparacaoGestores } from "@/components/farol/ComparacaoGestores";
import { importarAbs, importarHeadCount, importarLms } from "@/lib/importacoes";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Importação e Comparação de Bases | DHL" },
      {
        name: "description",
        content:
          "Importe Head Count, LMS e ABS, mantenha o histórico e compare os gestores de cada base para achar divergências.",
      },
      { property: "og:title", content: "Importação e Comparação de Bases | DHL" },
      {
        property: "og:description",
        content: "Envio das bases com histórico permanente e comparativo de gestores entre bases.",
      },
    ],
  }),
  component: Admin,
});

function Admin() {
  const qc = useQueryClient();
  const apos = async <T,>(p: Promise<T>) => {
    const r = await p;
    await qc.invalidateQueries();
    return r;
  };

  return (
    <Layout titulo="Importação de Bases" comFiltros={false}>
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 md:grid-cols-3">
          <CartaoImportacao
            titulo="Head Count"
            descricao="Substitui a base de colaboradores ativos."
            mapeamento={["A → Matrícula", "B → Usuário", "E → Coordenador"]}
            onArquivo={(c, l, n) => apos(importarHeadCount(c, l, n))}
          />
          <CartaoImportacao
            titulo="LMS"
            descricao="Usuários, coordenadores e lançamentos do dia. Nomes invertidos são normalizados automaticamente."
            mapeamento={["A → Usuário", "B → Coordenador (Sobrenome Nome)"]}
            onArquivo={(c, l, n) => apos(importarLms(c, l, n))}
          />
          <CartaoImportacao
            titulo="ABS (Ausências)"
            descricao="Ausências do período, cruzadas por matrícula ou nome normalizado."
            mapeamento={["B → Matrícula", "C → Nome", "F → Coordenador", "K → Dia ausente"]}
            onArquivo={(c, l, n) => apos(importarAbs(c, l, n))}
          />
        </div>

        <ComparacaoGestores />
      </div>
    </Layout>
  );
}
