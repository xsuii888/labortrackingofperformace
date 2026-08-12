import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { chaveNome } from "@/lib/import-utils";

export type StatusComparacao = "OK" | "Divergência" | "Não encontrado";

export type LinhaGestor = {
  nome: string;
  usuario: string;
  gestorLms: string;
  gestorAbs: string;
  status: StatusComparacao;
};

function normalizaGestor(v: string) {
  return chaveNome(v ?? "");
}

/**
 * Compara o gestor cadastrado no LMS (User Maintenance) com o gestor do ABS
 * (Head Count). Disponível apenas para usuários com papel de administrador —
 * a verificação acontece no servidor, nunca no navegador.
 */
export const compararGestores = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<LinhaGestor[]> => {
    const { supabase, userId } = context;

    const { data: papeis } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin");

    if (!papeis?.length) throw new Error("Acesso restrito aos administradores");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const client = supabase as any;
    const [{ data: lms }, { data: abs }] = await Promise.all([
      client.from("user_maintenance").select("usuario,user_norm,nome,nome_norm,gestor").limit(20000),
      client.from("abs_head_count").select("usuario,user_norm,nome,nome_norm,gestor").limit(20000),
    ]);

    type Reg = {
      usuario: string;
      user_norm: string;
      nome: string;
      nome_norm: string;
      gestor: string;
    };

    const linhas = new Map<string, LinhaGestor>();

    const chaveDe = (r: Reg) => (r.user_norm || r.usuario || r.nome_norm || chaveNome(r.nome)).toUpperCase();

    for (const r of (lms ?? []) as Reg[]) {
      const k = chaveDe(r);
      if (!k) continue;
      linhas.set(k, {
        nome: r.nome || r.usuario,
        usuario: r.usuario,
        gestorLms: r.gestor ?? "",
        gestorAbs: "",
        status: "Não encontrado",
      });
    }

    // Índice auxiliar por nome normalizado para casar quando o User difere.
    const porNome = new Map<string, string>();
    for (const [k, l] of linhas) if (l.nome) porNome.set(chaveNome(l.nome), k);

    for (const r of (abs ?? []) as Reg[]) {
      const direta = chaveDe(r);
      const k =
        (linhas.has(direta) && direta) ||
        porNome.get(r.nome_norm || chaveNome(r.nome)) ||
        direta;
      if (!k) continue;
      const atual = linhas.get(k);
      linhas.set(k, {
        nome: atual?.nome || r.nome,
        usuario: atual?.usuario || r.usuario || r.nome,
        gestorLms: atual?.gestorLms ?? "",
        gestorAbs: r.gestor ?? "",
        status: "Não encontrado",
      });
    }

    return [...linhas.values()]
      .map((l) => {
        const a = normalizaGestor(l.gestorLms);
        const b = normalizaGestor(l.gestorAbs);
        const status: StatusComparacao = !a || !b ? "Não encontrado" : a === b ? "OK" : "Divergência";
        return { ...l, status };
      })
      .sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR"));
  });
