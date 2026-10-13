import test from "node:test";
import { gerarBlocoReport } from "@/lib/report-text";
import type { ColabRow } from "@/lib/farol";

function linha(parcial: Partial<ColabRow>): ColabRow {
  const marcas = {
    ISTART: { feito: true, tempo: 60 },
    PAUSA: { feito: true, tempo: 60 },
    LUNCH: { feito: true, tempo: 60 },
    IEND: { feito: true, tempo: 60 },
  };
  return {
    registro: "R1", nome: "Colaborador Um", nome_norm: "colaborador um",
    gestor: "Gestor", filial: "Porto Alegre", cargo: "Operador",
    turno: "1º TURNO", escala: "6x1", usuario: "u1", user_norm: "u1",
    dia: "2026-10-09", regiao: "SUL", status: "ATIVO",
    escalado: true, ausente: false, motivo: null, considerado: true,
    marcas, ...parcial,
  } as ColabRow;
}

test("debug", () => {
  const linhas = [
    linha({}),
    linha({
      registro: "R2", usuario: "u2", user_norm: "u2",
      nome: "Colaborador Dois", nome_norm: "colaborador dois",
      marcas: { ...linha({}).marcas, ISTART: { feito: true, tempo: 901 } },
    }),
  ];
  console.log("=== TEXTO ===");
  console.log(gerarBlocoReport("Porto Alegre", "1º TURNO", linhas));
  console.log("=== FIM ===");
});
