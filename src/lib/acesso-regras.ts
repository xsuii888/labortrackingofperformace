export function acessoPermitido(status: string | undefined, emailConfirmado: boolean) {
  return status === "aprovado" && emailConfirmado;
}
export function admPermitido(status: string | undefined, emailConfirmado: boolean, papeis: string[]) {
  return acessoPermitido(status, emailConfirmado) && papeis.includes("admin");
}
