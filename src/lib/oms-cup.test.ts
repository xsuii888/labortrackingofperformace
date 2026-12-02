import { test } from "node:test";
import { strict as assert } from "node:assert";
import { cupSchema, goalDifference, rankTeams } from "./oms-cup";

const team = { name: "Time", wins: 0, draws: 0, losses: 0, goalsFor: 5, goalsAgainst: 2, cards: 0, points: 0 };
const match = { home: "", away: "", homeScore: null, awayScore: null };
const cup = { groups: Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => ({ ...team }))), stages: [4,4,2,1].map(n => Array.from({ length: n }, () => ({ ...match }))) };
test("fase de grupos contém quatro grupos de quatro", () => {
  assert.equal(cupSchema.safeParse(cup).success, true);
  assert.equal(cupSchema.safeParse({ ...cup, groups: cup.groups.slice(1) }).success, false);
  assert.equal(cupSchema.safeParse({ ...cup, groups: cup.groups.map(g => g.slice(1)) }).success, false);
});
test("preliminares têm quatro confrontos de duas equipes", () => {
  assert.equal(cupSchema.safeParse({ ...cup, stages: [Array(3).fill(match), ...cup.stages.slice(1)] }).success, false);
});
test("quartas têm quatro confrontos de duas equipes", () => {
  assert.equal(cupSchema.safeParse({ ...cup, stages: [cup.stages[0], Array(3).fill(match), ...cup.stages.slice(2)] }).success, false);
});
test("semi tem dois confrontos de duas equipes", () => {
  assert.equal(cupSchema.safeParse({ ...cup, stages: [cup.stages[0],cup.stages[1],Array(3).fill(match),cup.stages[3]] }).success, false);
});
test("final tem um confronto de duas equipes", () => {
  assert.equal(cupSchema.safeParse({ ...cup, stages: [cup.stages[0],cup.stages[1],cup.stages[2],Array(2).fill(match)] }).success, false);
});
test("saldo de gols subtrai sofridos dos pontuados", () => assert.equal(goalDifference(team), 3));
test("classificação prioriza pontos e depois saldo", () => {
  assert.deepEqual(rankTeams([team, { ...team, name: "Líder", points: 6 }]).map(r => r.team.name), ["Líder", "Time"]);
});