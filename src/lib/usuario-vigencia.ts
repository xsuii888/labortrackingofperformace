/** Browser-safe dates shared by daily, weekly, monthly and report rows. */
export type UsuarioVigencia = { registro: string; usuario: string; inicio: string };

export const normalizaRegistro = (v: string) => v.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

export function usuarioNaData(
  registro: string,
  dia: string,
  vigencias: UsuarioVigencia[],
): string | undefined {
  const reg = normalizaRegistro(registro);
  let vigente: UsuarioVigencia | undefined;
  for (const v of vigencias) {
    if (normalizaRegistro(v.registro) !== reg || v.inicio > dia) continue;
    if (!vigente || v.inicio > vigente.inicio) vigente = v;
  }
  return vigente?.usuario.trim().toUpperCase();
}