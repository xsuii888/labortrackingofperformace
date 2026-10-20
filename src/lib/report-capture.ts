import { toJpeg } from "html-to-image";

/** Resolve token-based SVG strokes for the image renderer, then restore them. */
export async function capturarReport(elemento: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d");
  const circulos = [...elemento.querySelectorAll("circle")];
  const estilos = circulos.map((circulo) => circulo.getAttribute("style"));
  try {
    if (context) {
      for (const circulo of circulos) {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = getComputedStyle(circulo).stroke;
        context.fillRect(0, 0, 1, 1);
        const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
        circulo.style.stroke = `rgb(${r}, ${g}, ${b})`;
        circulo.style.transition = "none";
      }
    }
    return await toJpeg(elemento, {
      cacheBust: true,
      quality: 0.94,
      pixelRatio: Math.min(1.5, Math.max(0.75, 24000 / Math.max(elemento.scrollHeight, 1))),
      width: elemento.scrollWidth,
      height: elemento.scrollHeight,
    });
  } finally {
    circulos.forEach((circulo, index) => {
      const estilo = estilos[index];
      if (estilo == null) circulo.removeAttribute("style");
      else circulo.setAttribute("style", estilo);
    });
  }
}
