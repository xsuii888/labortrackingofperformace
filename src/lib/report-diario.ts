import {
  ATIVIDADES,
  FILTROS_PADRAO,
  calcAderencia,
  filiaisComDados,
  rankingFiliais,
  siglaFilial,
  type ColabRow,
} from "@/lib/farol";

/** Escopo independente do painel: HUB/LR não é uma região das filiais normais. */
export function filtrosReportDiario(dia: string, regiao: string) {
  return {
    ...FILTROS_PADRAO([dia]),
    regioes: regiao === "HUB/LR" ? [] : [regiao],
    hubLr: regiao === "HUB/LR",
  };
}

export function diaAnterior(agora = new Date()) {
  const dia = new Date(agora);
  dia.setDate(dia.getDate() - 1);
  return `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, "0")}-${String(dia.getDate()).padStart(2, "0")}`;
}

/** Mesma média por filial do Resultado Geral e mesmo calcAderencia do Farol. */
export function apurarReportDiario(linhas: ColabRow[]) {
  const comDados = filiaisComDados(linhas);
  const escopo = linhas.filter((linha) => comDados.has(linha.filial));
  const ranking = rankingFiliais(escopo, comDados);
  const geral = ranking.length
    ? ranking.reduce((soma, item) => soma + item.pct, 0) / ranking.length
    : null;
  const aderencia = calcAderencia(escopo);
  const temBase = escopo.some((linha) => linha.considerado);
  const turnos = ["1º TURNO", "2º TURNO", "3º TURNO"].map((turno) => {
    const base = escopo.filter((linha) => linha.turno === turno);
    const porFilial = rankingFiliais(base, comDados);
    return {
      turno,
      geral: porFilial.length
        ? porFilial.reduce((soma, item) => soma + item.pct, 0) / porFilial.length
        : null,
      aderencia: calcAderencia(base),
      temBase: base.some((linha) => linha.considerado),
    };
  });
  return { geral, aderencia, temBase, melhorFilial: ranking[0]?.filial ?? null, turnos };
}

export function gerarTextoReportDiario(dia: string, regiao: string, linhas: ColabRow[]) {
  const resultado = apurarReportDiario(linhas);
  const data = new Date(`${dia}T12:00:00`);
  const mes = new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(data);
  const dataTexto = `${String(data.getDate()).padStart(2, "0")} de ${mes.charAt(0).toUpperCase()}${mes.slice(1)}`;
  const pct = (valor: number | null) =>
    valor === null ? "Sem dados" : `${Math.round(valor * 100)}%`;
  const atividades = (base: typeof resultado.aderencia, temBase: boolean) =>
    ATIVIDADES.map(
      (atividade) => `${atividade}: ${temBase ? pct(base[atividade].pct) : "Sem dados"}`,
    ).join("\n");
  const nomes = ["Primeiro", "Segundo", "Terceiro"];
  return [
    "Bom dia time, tudo certo?",
    `Segue a visão de aderência nos lançamentos referente ao dia ${dataTexto} ${regiao === "HUB/LR" ? "no HUB/LR" : `na regional ${regiao}`}.`,
    `Melhor Filial do dia: ${resultado.melhorFilial ? `${siglaFilial(resultado.melhorFilial)}👑` : "Sem dados"}`,
    `RESULTADO GERAL : ${pct(resultado.geral)}\n${atividades(resultado.aderencia, resultado.temBase)}`,
    ...resultado.turnos.map(
      (turno, index) =>
        `RESULTADO GERAL : ${pct(turno.geral)}\nParcial ${nomes[index]} Turno:\n${atividades(turno.aderencia, turno.temBase)}`,
    ),
  ].join("\n\n");
}
