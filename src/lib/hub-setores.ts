export const SETORES_HUB = ["INBOUND", "OUTBOUND", "LR", "AUTOMOTIVO"] as const;
export const TURNOS_HUB = ["1º TURNO", "2º TURNO", "3º TURNO"] as const;
export type HubSetor = { gestor: string; turno: string; setor: string };

export function rotuloSetorHub(setor: string) {
  return setor === "INBOUND" ? "IN" : setor === "OUTBOUND" ? "OUT" : setor;
}

const normalizar = (v: string) => v.trim().replace(/\s+/g, " ").toUpperCase();
export const chaveSetorHub = (gestor: string, turno: string) => `${normalizar(gestor)}|${turno}`;

export function resolverSetorHub(filial: string, gestor: string, turno: string, configuracao: HubSetor[]) {
  const salvo = configuracao.find((c) => chaveSetorHub(c.gestor, c.turno) === chaveSetorHub(gestor, turno));
  if (salvo?.setor) return salvo.setor;
  return filial === "LR" ? "LR" : "Sem setor";
}