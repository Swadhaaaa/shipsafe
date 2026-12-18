// Compares two assessments of the same project, oldest first.
export function compareAssessments(previous, current) {
  const before = new Map(previous.checklistResponses.map((item) => [item.checkId, item]));
  const toItem = ({ checkId, checkName }) => ({ checkId, checkName });
  const isOpen = (item) => item.answer !== 'not_applicable' && !item.completed;
  const items = current.checklistResponses;

  return {
    previousScore: previous.readinessScore,
    currentScore: current.readinessScore,
    scoreDifference: current.readinessScore - previous.readinessScore,
    newlyCompleted: items.filter((item) => item.completed && !before.get(item.checkId)?.completed).map(toItem),
    newlyBroken: items.filter((item) => isOpen(item) && before.get(item.checkId)?.completed).map(toItem),
    remainingIssues: items.filter(isOpen).map(toItem),
  };
}
