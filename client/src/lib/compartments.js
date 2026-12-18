// Each check becomes one compartment of the ship. Its state is one of:
// open (no answer yet), skipped, flooded, done or verified.
function getState(response) {
  if (!response?.answer) return 'open';
  if (response.answer === 'not_applicable') return 'skipped';
  if (response.verified) return 'verified';
  return response.completed ? 'done' : 'flooded';
}

export function toCompartments(checklist, responses = []) {
  return checklist.map((check) => {
    const response = responses.find((item) => item.checkId === check.id);
    return { id: check.id, label: check.shortName, weight: check.weight, state: getState(response) };
  });
}
