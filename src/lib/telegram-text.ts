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

/** Linhas de contagem do ISTART que devem sair em negrito no Telegram. */
const LINHAS_NEGRITO = /^(LOGADOS ESPERADOS|LOGADOS|TEMPO SAUD[ÁA]VEL|FORA DO TEMPO|PENDENTES):/;

/** Prepara o texto para o parse_mode HTML do Telegram. */
export function escaparHtmlTelegram(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Coloca em negrito as linhas de contagem do ISTART.
 * Cada linha é envolvida sozinha, então a divisão em partes nunca abre uma tag sem fechar.
 */
export function textoComNegritoTelegram(texto: string): string {
  return texto
    .split("\n")
    .map((linha) =>
      LINHAS_NEGRITO.test(linha) ? `<b>${escaparHtmlTelegram(linha)}</b>` : escaparHtmlTelegram(linha),
    )
    .join("\n");
}
