/** Status do cadastro Head Count; não depende do status do User Maintenance. */
export function headCountDesligado(status: string | null | undefined): boolean {
  const valor = (status ?? "").trim().toLocaleUpperCase("pt-BR");
  return valor === "INATIVO" || valor === "DESLIGADO";
}