/** Split at line boundaries where possible, without dropping names or splitting surrogate pairs. */
export function dividirTextoTelegram(texto: string, limite = 4096): string[] {
  const partes: string[] = [];
  let restante = texto;
  while (restante.length > limite) {
    let corte = restante.lastIndexOf("\n", limite);
    if (corte < 1) corte = limite;
    const ultimo = restante.charCodeAt(corte - 1);
    if (ultimo >= 0xd800 && ultimo <= 0xdbff) corte -= 1;
    partes.push(restante.slice(0, corte));
    restante = restante.slice(corte);
  }
  if (restante) partes.push(restante);
  return partes;
}
