import Assessment from './models/Assessment.js';
import Project from './models/Project.js';
import { CHECKLIST } from './services/checklist.js';
import { evaluateReadiness } from './services/scoring.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// "missing" and "skipped" list check IDs. Sample results are never marked as
// verified, because ShipSafe did not really test these made-up projects.
const SAMPLES = [
  {
    project: {
      name: 'Tiffin Express',
      description: 'Lunch ordering for offices, with live delivery updates.',
      technologies: ['React', 'Node.js', 'MongoDB'],
      environment: 'Production',
    },
    history: [
      { daysAgo: 12, missing: ['tests', 'backup', 'rollback', 'logging', 'dependencies'] },
      { daysAgo: 6, missing: ['rollback', 'dependencies'] },
      { daysAgo: 1, missing: ['dependencies'] },
    ],
  },
  {
    project: {
      name: 'Campus Notes',
      description: 'Share and search lecture notes by subject.',
      technologies: ['React', 'Express', 'MongoDB'],
      environment: 'Staging',
    },
    history: [
      { daysAgo: 8, missing: ['tests', 'backup', 'rollback', 'health', 'logging'] },
      { daysAgo: 2, missing: ['backup', 'logging'] },
    ],
  },
  {
    project: {
      name: 'Queue Buddy',
      description: 'Clinic waiting times on your phone.',
      technologies: ['React Native', 'Node.js'],
      environment: 'Development',
    },
    history: [{ daysAgo: 3, missing: ['tests', 'rollback', 'configuration'], skipped: ['backup'] }],
  },
  {
    project: {
      name: 'Rent Ledger',
      description: 'Rent receipts and reminders for small landlords.',
      technologies: ['Next.js', 'PostgreSQL'],
      environment: 'Production',
    },
    history: [{ daysAgo: 4, missing: ['tests', 'environment', 'backup', 'rollback', 'health', 'configuration'] }],
  },
];

function buildSampleResponses({ missing, skipped = [] }) {
  return CHECKLIST.map((check) => {
    const isSkipped = skipped.includes(check.id);
    const completed = !isSkipped && !missing.includes(check.id);
    let answer = completed ? 'done' : 'not_done';
    if (isSkipped) answer = 'not_applicable';
    return {
      checkId: check.id,
      checkName: check.name,
      weight: check.weight,
      answer,
      completed,
      verified: false,
      note: completed ? 'Sample data' : '',
    };
  });
}

export async function insertSampleData() {
  for (const { project: fields, history } of SAMPLES) {
    const project = await Project.create(fields);
    for (const entry of history) {
      const checklistResponses = buildSampleResponses(entry);
      await Assessment.create({
        projectId: project._id,
        environment: project.environment,
        checklistResponses,
        ...evaluateReadiness(checklistResponses, project.environment),
        createdAt: new Date(Date.now() - entry.daysAgo * DAY_MS),
      });
    }
  }
}
