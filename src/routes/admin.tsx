import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Layout, Painel } from "@/components/farol/Layout";
import { supabase } from "@/integrations/supabase/client";
import { REGIOES } from "@/lib/farol";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Importação de Bases | Farol de Lançamentos DHL" },
      {
        name: "description",
        content: "Importe as bases Head Count, LMS e ABS PLUS para alimentar o Farol de Lançamentos.",
      },
      { property: "og:title", content: "Importação de Bases | Farol de Lançamentos DHL" },
      {
        property: "og:description",
        content: "Envio diário das bases Head Count, LMS e ABS PLUS com histórico automático.",
      },
    ],
  }),
  component: Admin,
});

type Linha = Record<string, string>;

function parseCsv(texto: string): Linha[] {
  const linhas = texto.replace(/\r/g, "").split("\n").filter((l) => l.trim());
  const primeira = linhas[0];
  if (!primeira) return [];
  const sep =
    [";", "\t", ","].sort(
      (a, b) => primeira.split(b).length - primeira.split(a).length,
    )[0] ?? ";";
  const head = primeira.split(sep).map((h) => h.trim().toLowerCase().replace(/"/g, ""));
  return linhas.slice(1).map((l) => {
    const cells = l.split(sep);
    const obj: Linha = {};
    head.forEach((h, i) => (obj[h] = (cells[i] ?? "").trim().replace(/^"|"$/g, "")));
    return obj;
  });
}

function pega(l: Linha, ...chaves: string[]) {
  for (const c of chaves) {
    const k = Object.keys(l).find((x) => x.includes(c));
    if (k && l[k]) return l[k];
  }
  return "";
}

function paraData(v: string) {
  if (!v) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  const m = v.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : "";
}

function paraSeg(v: string) {
  if (!v) return null;
  const p = v.split(":").map((n) => parseInt(n, 10) || 0);
  if (p.length === 3) return (p[0] ?? 0) * 3600 + (p[1] ?? 0) * 60 + (p[2] ?? 0);
  if (p.length === 2) return (p[0] ?? 0) * 60 + (p[1] ?? 0);
  const n = parseFloat(v.replace(",", "."));
  return isNaN(n) ? null : Math.round(n);
}


function regiaoDaFilial(f: string) {
  for (const [r, fs] of Object.entries(REGIOES)) if (fs.includes(f.toUpperCase())) return r;
  return "Outros";
}

async function inserirEmLotes(tabela: string, linhas: object[]) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const client = supabase as any;
  for (let i = 0; i < linhas.length; i += 500) {
    const { error } = await client.from(tabela).insert(linhas.slice(i, i + 500));
    if (error) throw error;
  }
}

function Cartao({
  titulo,
  descricao,
  colunas,
  onArquivo,
}: {
  titulo: string;
  descricao: string;
  colunas: string;
  onArquivo: (linhas: Linha[], nome: string) => Promise<string>;
}) {
  const [carregando, setCarregando] = useState(false);

  return (
    <Painel titulo={titulo}>
      <p className="mb-1 text-[11px] font-semibold text-neutral-700">{descricao}</p>
      <p className="mb-2 text-[10px] text-neutral-600">Colunas esperadas: {colunas}</p>
      <label className="inline-flex cursor-pointer items-center rounded-sm bg-dhl-red px-3 py-1.5 text-xs font-bold text-dhl-cream hover:brightness-110">
        {carregando ? "Processando…" : "Selecionar arquivo CSV"}
        <input
          type="file"
          accept=".csv,text/csv,text/plain"
          className="hidden"
          disabled={carregando}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setCarregando(true);
            try {
              const linhas = parseCsv(await file.text());
              const msg = await onArquivo(linhas, file.name);
              toast.success(msg);
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Falha na importação");
            } finally {
              setCarregando(false);
              e.target.value = "";
            }
          }}
        />
      </label>
    </Painel>
  );
}

function Admin() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const client = supabase as any;

  const registrar = (base: string, data: string | null, linhas: number, arquivo: string) =>
    client.from("importacoes").insert({ base, data, linhas, arquivo });

  return (
    <Layout titulo="Importação de Bases">
      <div className="grid gap-2 md:grid-cols-3">
        <Cartao
          titulo="Head Count"
          descricao="Substitui a base de colaboradores ativos."
          colunas="Matricula; Usuario LMS; Nome; Gestor; Cargo; Filial; Regiao; Turno; Status"
          onArquivo={async (linhas, nome) => {
            const regs = linhas
              .map((l) => {
                const filial = pega(l, "filial").toUpperCase();
                return {
                  matricula: pega(l, "matric", "registro"),
                  user_lms: pega(l, "user", "usuario lms", "usuário").toUpperCase(),
                  nome: pega(l, "nome"),
                  gestor: pega(l, "gestor"),
                  cargo: pega(l, "cargo"),
                  filial,
                  regiao: pega(l, "regi") || regiaoDaFilial(filial),
                  turno: pega(l, "turno"),
                  status: pega(l, "status") || "Ativo",
                };
              })
              .filter((r) => r.user_lms && r.filial);
            if (!regs.length) throw new Error("Nenhuma linha válida encontrada");
            await client.from("head_count").delete().neq("user_lms", "");
            await inserirEmLotes("head_count", regs);
            await registrar("Head Count", null, regs.length, nome);
            return `${regs.length} colaboradores importados`;
          }}
        />

        <Cartao
          titulo="LMS"
          descricao="Lançamentos do dia. Reimportar a mesma data substitui os registros."
          colunas="Data; Usuario; Detail Level Group; Total; JnPdBrk"
          onArquivo={async (linhas, nome) => {
            const regs = linhas
              .map((l) => ({
                data: paraData(pega(l, "data", "date")),
                user_lms: pega(l, "user", "usuario", "usuário").toUpperCase(),
                atividade: pega(l, "detail", "atividade", "group").toUpperCase(),
                total_seg: paraSeg(pega(l, "total")),
                jnpdbrk_seg: paraSeg(pega(l, "jnpdbrk", "jn")),
              }))
              .filter((r) => r.data && r.user_lms && r.atividade);
            if (!regs.length) throw new Error("Nenhuma linha válida encontrada");
            const datas = [...new Set(regs.map((r) => r.data))];
            await client.from("lms_entries").delete().in("data", datas);
            await inserirEmLotes("lms_entries", regs);
            await registrar("LMS", datas[0] ?? null, regs.length, nome);
            return `${regs.length} lançamentos importados (${datas.join(", ")})`;
          }}
        />

        <Cartao
          titulo="ABS PLUS"
          descricao="Presenças e ausências justificadas do dia."
          colunas="Data; Usuario; Status (Presente/Ausente); Motivo"
          onArquivo={async (linhas, nome) => {
            const regs = linhas
              .map((l) => {
                const motivo = pega(l, "motivo", "justific");
                const st = pega(l, "status", "presen").toLowerCase();
                const ausente = !!motivo || st.startsWith("aus") || st === "não" || st === "nao";
                return {
                  data: paraData(pega(l, "data", "date")),
                  user_lms: pega(l, "user", "usuario", "usuário").toUpperCase(),
                  presente: !ausente,
                  motivo: ausente ? motivo || "Ausente" : null,
                };
              })
              .filter((r) => r.data && r.user_lms);
            if (!regs.length) throw new Error("Nenhuma linha válida encontrada");
            const datas = [...new Set(regs.map((r) => r.data))];
            await client.from("abs_plus").delete().in("data", datas);
            await inserirEmLotes("abs_plus", regs);
            await registrar("ABS PLUS", datas[0] ?? null, regs.length, nome);
            return `${regs.length} registros de presença importados`;
          }}
        />
      </div>
    </Layout>
  );
}
