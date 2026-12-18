import { CHECKLIST } from './checklist.js';

const toPercent = (part, whole) => (whole === 0 ? 0 : Math.round((part / whole) * 100));
const sumWeights = (responses) => responses.reduce((total, response) => total + response.weight, 0);

export function getStatus(score, blockerCount) {
  if (blockerCount > 0) return 'Blocked';
  if (score >= 80) return 'Ready for review';
  if (score >= 50) return 'Needs attention';
  return 'High risk';
}

// Turns checklist responses into a score, a status and a list of things to fix.
export function evaluateReadiness(responses, environment) {
  const applicable = responses.filter((response) => response.answer !== 'not_applicable');
  const completed = applicable.filter((response) => response.completed);
  const incomplete = applicable.filter((response) => !response.completed);
  const verified = completed.filter((response) => response.verified);

  const issues = incomplete.map((response) => {
    const check = CHECKLIST.find((item) => item.id === response.checkId);
    return {
      checkId: check.id,
      checkName: check.name,
      risk: check.risk,
      action: check.action,
      critical: check.critical,
    };
  });

  // Development builds are experiments, so critical checks only warn there.
  const blocksRelease = environment !== 'Development';
  const criticalBlockers = blocksRelease ? issues.filter((issue) => issue.critical) : [];
  const readinessScore = toPercent(sumWeights(completed), sumWeights(applicable));

  return {
    readinessScore,
    verifiedPercent: toPercent(sumWeights(verified), sumWeights(completed)),
    status: getStatus(readinessScore, criticalBlockers.length),
    criticalBlockers,
    recommendations: issues,
  };
}
