import { describe, expect, it } from 'vitest';
import { CHECKLIST } from '../src/services/checklist.js';
import { compareAssessments } from '../src/services/compare.js';
import { evaluateReadiness } from '../src/services/scoring.js';

function respond({ missing = [], skipped = [], verified = [] } = {}) {
  return CHECKLIST.map(({ id, name, weight }) => {
    const skip = skipped.includes(id);
    const completed = !skip && !missing.includes(id);
    return {
      checkId: id,
      checkName: name,
      weight,
      answer: skip ? 'not_applicable' : completed ? 'done' : 'not_done',
      completed,
      verified: verified.includes(id),
    };
  });
}

describe('evaluateReadiness', () => {
  it('uses weights that add up to 100', () => {
    expect(CHECKLIST.reduce((total, check) => total + check.weight, 0)).toBe(100);
  });

  it('gives 100 and Ready for review when everything is done', () => {
    const result = evaluateReadiness(respond(), 'Production');
    expect(result).toMatchObject({ readinessScore: 100, status: 'Ready for review', recommendations: [] });
  });

  it.each(['tests', 'environment', 'backup', 'rollback'])('blocks a score of 85 when %s is missing', (id) => {
    const result = evaluateReadiness(respond({ missing: [id] }), 'Production');
    expect(result.readinessScore).toBe(85);
    expect(result.status).toBe('Blocked');
    expect(result.criticalBlockers.map((item) => item.checkId)).toEqual([id]);
  });

  it('only warns about critical checks in Development', () => {
    const result = evaluateReadiness(respond({ missing: ['rollback'] }), 'Development');
    expect(result.status).toBe('Ready for review');
    expect(result.criticalBlockers).toEqual([]);
    expect(result.recommendations).toHaveLength(1);
  });

  it('leaves out checks that do not apply', () => {
    const result = evaluateReadiness(respond({ skipped: ['backup'], missing: ['logging'] }), 'Production');
    expect(result.readinessScore).toBe(88); // 75 of 85
    expect(result.status).toBe('Ready for review');
  });

  it.each([
    [['health', 'logging'], 80, 'Ready for review'],
    [['health', 'logging', 'dependencies'], 70, 'Needs attention'],
  ])('with %j missing scores %i and is %s', (missing, score, status) => {
    expect(evaluateReadiness(respond({ missing }), 'Production')).toMatchObject({ readinessScore: score, status });
  });

  it('uses High risk below 50', () => {
    const missing = ['tests', 'environment', 'backup', 'health'];
    expect(evaluateReadiness(respond({ missing }), 'Development')).toMatchObject({ readinessScore: 45, status: 'High risk' });
  });

  it('reports how much of the completed weight was verified', () => {
    const result = evaluateReadiness(respond({ verified: ['health', 'dependencies'] }), 'Production');
    expect(result.verifiedPercent).toBe(20);
  });
});

describe('compareAssessments', () => {
  const snapshot = (options) => {
    const checklistResponses = respond(options);
    return { checklistResponses, ...evaluateReadiness(checklistResponses, 'Production') };
  };

  it('lists fixed, broken and remaining checks', () => {
    const result = compareAssessments(snapshot({ missing: ['tests', 'health'] }), snapshot({ missing: ['health', 'logging'] }));
    const ids = (list) => list.map((item) => item.checkId);
    expect(result.scoreDifference).toBe(5);
    expect(ids(result.newlyCompleted)).toEqual(['tests']);
    expect(ids(result.newlyBroken)).toEqual(['logging']);
    expect(ids(result.remainingIssues)).toEqual(['health', 'logging']);
  });
});
