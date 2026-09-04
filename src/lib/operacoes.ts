/**
 * Parametrização das operações do Farol de Cultura.
 * A primeira coluna das planilhas PD e PC traz o nome da operação (BI);
 * aqui ele é convertido na sigla da filial correspondente.
 */
import { limpaTexto } from "@/lib/import-utils";

export const OPERACOES: { operacao: string; filial: string }[] = [
  { operacao: "XD Rede Ceara TSP", filial: "FOR" },
  { operacao: "XD Rede Goias TSP", filial: "GYN" },
  { operacao: "XD Rede Guarulhos TSP", filial: "SPG" },
  { operacao: "XD Rede Louveira TSP", filial: "LOU" },
  { operacao: "XD Rede Parana TSP", filial: "CWB" },
  { operacao: "XD Rede Pernambuco TSP", filial: "REC" },
  { operacao: "XD Rede Ribeirao Preto TSP", filial: "RAO" },
  { operacao: "XD Rede Rio de Janeiro TSP", filial: "RIO" },
  { operacao: "XD Rede Rio Grande do Sul TSP", filial: "POA" },
  { operacao: "XD Rede Santa Catarina TSP", filial: "JOI" },
  { operacao: "XD Rede Bahia TSP", filial: "SSA" },
  { operacao: "XD Rede Minas Gerais TSP", filial: "BHZ" },
  { operacao: "XD Rede Sao Paulo TSP", filial: "SPB" },
  { operacao: "XD Rede Espirito Santo TSP", filial: "VIX" },
];

const PORCHAVE = new Map(OPERACOES.map((o) => [limpaTexto(o.operacao), o.filial]));

/** Sigla da filial a partir do nome da operação (tolerante a acentos e espaços). */
export function filialDaOperacao(nome: string): string {
  const chave = limpaTexto(nome);
  if (!chave) return "";
  const exata = PORCHAVE.get(chave);
  if (exata) return exata;
  // Já veio a sigla direto na planilha (ex.: "VIX", "FILIAL VIX", "HUB").
  const primeira = chave.replace(/\bFILIA(?:L|IS)\b/g, "").trim().split(" ")[0] ?? "";
  const norm = primeira === "SP" ? "SPB" : primeira;
  const sigla = OPERACOES.find((o) => o.filial === norm)?.filial;
  if (sigla) return sigla;
  // Casamento parcial: "XD Rede Sao Paulo" sem o sufixo TSP, por exemplo.
  for (const [k, v] of PORCHAVE) {
    if (chave.includes(k) || k.includes(chave)) return v;
  }
  return "";
}
