import { z } from "zod";

const count = z.number().int().min(0).max(9999);
export const cupTeamSchema = z.object({
  name: z.string().trim().max(80), wins: count, draws: count, losses: count,
  goalsFor: count, goalsAgainst: count, cards: count, points: count,
});
const matchSchema = z.object({
  home: z.string().trim().max(80), away: z.string().trim().max(80),
  homeScore: count.nullable(), awayScore: count.nullable(),
});
export const cupSchema = z.object({
  groups: z.array(z.array(cupTeamSchema).length(4)).length(4),
  stages: z.tuple([
    z.array(matchSchema).length(4), z.array(matchSchema).length(4),
    z.array(matchSchema).length(2), z.array(matchSchema).length(1),
  ]),
});
export type Cup = z.infer<typeof cupSchema>;
export type CupTeam = z.infer<typeof cupTeamSchema>;
export const STAGES = ["Preliminares", "Quartas de final", "Semifinais", "Final"] as const;
export const GROUPS = ["A", "B", "C", "D"] as const;
export function goalDifference(team: CupTeam) { return team.goalsFor - team.goalsAgainst; }
export function rankTeams(teams: CupTeam[]) {
  return teams.map((team, index) => ({ team, index })).sort((a, b) =>
    b.team.points - a.team.points || goalDifference(b.team) - goalDifference(a.team) ||
    b.team.goalsFor - a.team.goalsFor || a.team.cards - b.team.cards || a.index - b.index,
  );
}