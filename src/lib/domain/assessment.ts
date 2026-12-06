export type AssessedSkill = "communication" | "time-focus" | "emotional-intelligence";
type Question = { id: number; skillSlug: AssessedSkill; options: {score: number}[] };
export function scoreAssessment(questions: Question[], input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const answers = input as Record<string, unknown>;
  if (Object.keys(answers).length !== questions.length ||
    questions.some(q => !Object.hasOwn(answers, String(q.id)) || !q.options.some(o => o.score === answers[q.id]))) return null;
  const score = (slug: AssessedSkill) => {
    const group = questions.filter(q => q.skillSlug === slug);
    const max = group.reduce((sum,q) => sum + Math.max(...q.options.map(o => o.score)),0);
    if (!max) throw new Error("Missing skill questions");
    return Math.round(100 * group.reduce((sum,q) => sum + (answers[q.id] as number),0) / max);
  };
  const commScore = score("communication"), timeScore = score("time-focus"), eqScore = score("emotional-intelligence");
  const recommendedSkillSlug: AssessedSkill = timeScore <= commScore && timeScore <= eqScore ? "time-focus" : eqScore <= commScore && eqScore <= timeScore ? "emotional-intelligence" : "communication";
  return {commScore,timeScore,eqScore,recommendedSkillSlug};
}
