import { supabase } from "@/integrations/supabase/client";
import { REGIOES } from "@/lib/farol";
import { chaveNome, col, limpaTexto, paraData, paraSeg, type LinhaBruta } from "@/lib/import-utils";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const client = supabase as any;

/** Insere registros em lotes de 500 para não estourar o limite da requisição. */
export async function inserirEmLotes(tabela: string, linhas: object[]) {
  for (let i = 0; i < linhas.length; i += 500) {
    const { error } = await client.from(tabela).insert(linhas.slice(i, i + 500));
    if (error) throw error;
  }
}

async function upsertGestores(linhas: object[]) {
  for (let i = 0; i < linhas.length; i += 500) {
    const { error } = await client
      .from("gestores_base")
      .upsert(linhas.slice(i, i + 500), { onConflict: "user_norm" });
    if (error) throw error;
  }
}

export function registrarImportacao(
  base: string,
  data: string | null,
  linhas: number,
  arquivo: string,
) {
  return client.from("importacoes").insert({ base, data, linhas, arquivo });
}

function regiaoDaFilial(f: string) {
  for (const [r, fs] of Object.entries(REGIOES)) if (fs.includes(f.toUpperCase())) return r;
  return "Outros";
}

/** Busca um valor pelo cabeçalho (fallback para colunas extras não posicionais). */
function porCabecalho(cabecalho: string[], l: LinhaBruta, ...chaves: string[]) {
  for (const c of chaves) {
    const i = cabecalho.findIndex((h) => limpaTexto(h).includes(limpaTexto(c)));
    if (i >= 0 && l[i]) return l[i]!.trim();
  }
  return "";
}

/** Head Count — A: matrícula, B: usuário, E: coordenador. */
export async function importarHeadCount(cabecalho: string[], linhas: LinhaBruta[], arquivo: string) {
  const regs = linhas
    .map((l) => {
      const filial = porCabecalho(cabecalho, l, "filial").toUpperCase();
      return {
        matricula: col(l, "A"),
        user_lms: col(l, "B").toUpperCase(),
        nome: porCabecalho(cabecalho, l, "nome") || col(l, "B"),
        gestor: col(l, "E"),
        cargo: porCabecalho(cabecalho, l, "cargo"),
        filial,
        regiao: porCabecalho(cabecalho, l, "regi") || regiaoDaFilial(filial),
        turno: porCabecalho(cabecalho, l, "turno"),
        status: porCabecalho(cabecalho, l, "status") || "Ativo",
      };
    })
    .filter((r) => r.user_lms);
  if (!regs.length) throw new Error("Nenhuma linha válida encontrada");

  await client.from("head_count").delete().neq("user_lms", "");
  await inserirEmLotes("head_count", regs);
  await upsertGestores(
    regs.map((r) => ({
      user_norm: chaveNome(r.user_lms),
      usuario: r.user_lms,
      matricula: r.matricula || null,
      nome: r.nome || null,
      gestor_hc: r.gestor || null,
    })),
  );
  await registrarImportacao("Head Count", null, regs.length, arquivo);
  return `${regs.length} colaboradores importados`;
}

/**
 * LMS — A: usuário, B: coordenador (nome vem como "Sobrenome Nome").
 * Quando a planilha também trouxer data/atividade, os lançamentos são gravados.
 */
export async function importarLms(cabecalho: string[], linhas: LinhaBruta[], arquivo: string) {
  const base = linhas
    .map((l) => ({
      usuario: col(l, "A").toUpperCase(),
      gestor: col(l, "B"),
      data: paraData(porCabecalho(cabecalho, l, "data", "date")),
      atividade: porCabecalho(cabecalho, l, "detail", "atividade", "group").toUpperCase(),
      total_seg: paraSeg(porCabecalho(cabecalho, l, "total")),
      jnpdbrk_seg: paraSeg(porCabecalho(cabecalho, l, "jnpdbrk", "jn")),
    }))
    .filter((r) => r.usuario);
  if (!base.length) throw new Error("Nenhuma linha válida encontrada");

  const lancamentos = base.filter((r) => r.data && r.atividade);
  const datas = [...new Set(lancamentos.map((r) => r.data))];
  if (lancamentos.length) {
    await client.from("lms_entries").delete().in("data", datas);
    await inserirEmLotes(
      "lms_entries",
      lancamentos.map((r) => ({
        data: r.data,
        user_lms: r.usuario,
        atividade: r.atividade,
        total_seg: r.total_seg,
        jnpdbrk_seg: r.jnpdbrk_seg,
      })),
    );
  }

  // Deduplica por usuário normalizado antes do upsert.
  const mapa = new Map<string, { user_norm: string; usuario: string; gestor_lms: string | null }>();
  for (const r of base)
    mapa.set(chaveNome(r.usuario), {
      user_norm: chaveNome(r.usuario),
      usuario: r.usuario,
      gestor_lms: r.gestor || null,
    });
  await upsertGestores([...mapa.values()]);
  await registrarImportacao("LMS", datas[0] ?? null, base.length, arquivo);
  return `${base.length} linhas do LMS processadas${
    lancamentos.length ? ` (${lancamentos.length} lançamentos)` : ""
  }`;
}

/** ABS — B: matrícula, C: nome, F: coordenador, K: dia ausente. */
export async function importarAbs(_cabecalho: string[], linhas: LinhaBruta[], arquivo: string) {
  const base = linhas
    .map((l) => ({
      matricula: col(l, "B"),
      nome: col(l, "C"),
      gestor: col(l, "F"),
      data: paraData(col(l, "K")),
    }))
    .filter((r) => r.matricula || r.nome);
  if (!base.length) throw new Error("Nenhuma linha válida encontrada");

  // Casa a matrícula do ABS com o usuário do Head Count.
  const { data: hc } = await client.from("head_count").select("matricula,user_lms,nome");
  const porMatricula = new Map<string, { user_lms: string }>(
    ((hc ?? []) as { matricula: string; user_lms: string }[]).map((h) => [h.matricula, h]),
  );
  const porNome = new Map<string, { user_lms: string }>(
    ((hc ?? []) as { nome: string; user_lms: string }[]).map((h) => [chaveNome(h.nome), h]),
  );

  const ausencias = base
    .map((r) => {
      const alvo = porMatricula.get(r.matricula) ?? porNome.get(chaveNome(r.nome));
      return alvo && r.data
        ? { data: r.data, user_lms: alvo.user_lms, presente: false, motivo: "Ausente (ABS)" }
        : null;
    })
    .filter((r): r is NonNullable<typeof r> => !!r);

  const datas = [...new Set(ausencias.map((a) => a.data))];
  if (datas.length) {
    await client.from("abs_plus").delete().in("data", datas);
    await inserirEmLotes("abs_plus", ausencias);
  }

  const mapa = new Map<string, object>();
  for (const r of base) {
    const alvo = porMatricula.get(r.matricula) ?? porNome.get(chaveNome(r.nome));
    const chave = chaveNome(alvo?.user_lms ?? r.nome);
    if (!chave) continue;
    mapa.set(chave, {
      user_norm: chave,
      usuario: alvo?.user_lms ?? r.nome,
      matricula: r.matricula || null,
      nome: r.nome || null,
      gestor_abs: r.gestor || null,
      dia_ausente: r.data || null,
    });
  }
  await upsertGestores([...mapa.values()]);
  await registrarImportacao("ABS", datas[0] ?? null, base.length, arquivo);
  return `${base.length} registros do ABS processados (${ausencias.length} ausências)`;
}
