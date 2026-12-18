import { HttpError } from '../middleware/errorHandler.js';
import { automaticChecks } from './checks/index.js';
import { CHECKLIST } from './checklist.js';

const ANSWERS = ['done', 'not_done', 'not_applicable'];
const MIN_NOTE_LENGTH = 5;
const MAX_NOTE_LENGTH = 500;
const BACKUP_MAX_AGE_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const asText = (value) => (typeof value === 'string' ? value.trim() : '');

export function checkBackupDate(value, now = new Date()) {
  const time = Date.parse(value);
  if (Number.isNaN(time)) return { passed: false, detail: 'The backup date is not valid.' };
  const age = Math.floor((now.getTime() - time) / DAY_MS);
  // One day of slack, because the user's date can be ahead of the server's.
  if (age < -1) return { passed: false, detail: 'The backup date is in the future.' };
  if (age > BACKUP_MAX_AGE_DAYS) {
    return { passed: false, detail: `The backup is ${age} days old. It must be ${BACKUP_MAX_AGE_DAYS} days old or newer.` };
  }
  return { passed: true, detail: `Backup dated ${value}.` };
}

// Finds missing or impossible answers before any check runs.
function findProblem(check, input) {
  if (!ANSWERS.includes(input?.answer)) return 'Choose an answer';
  if (input.answer === 'not_applicable' && !check.canSkip) return 'This check applies to every project';
  if (input.answer !== 'done') return null;

  if (automaticChecks[check.id]) return asText(input.value) ? null : 'Add the details ShipSafe needs to test this';
  const note = asText(input.note);
  if (note.length < MIN_NOTE_LENGTH) return 'Add a short note as proof';
  if (note.length > MAX_NOTE_LENGTH) return `Keep the note under ${MAX_NOTE_LENGTH} characters`;
  if (check.evidence === 'noteAndDate' && !asText(input.date)) return 'Add the backup date';
  return null;
}

async function buildResponse(check, input) {
  const response = {
    checkId: check.id,
    checkName: check.name,
    weight: check.weight,
    answer: input.answer,
    completed: false,
    verified: false,
    note: '',
    detail: '',
  };
  if (input.answer !== 'done') return response;

  const runCheck = automaticChecks[check.id];
  if (runCheck) {
    const { passed, detail } = await runCheck(asText(input.value));
    return { ...response, completed: passed, verified: passed, detail };
  }

  response.note = asText(input.note);
  if (check.evidence === 'noteAndDate') {
    const { passed, detail } = checkBackupDate(asText(input.date));
    return { ...response, completed: passed, detail };
  }
  return { ...response, completed: true };
}

// Validates the submitted answers, runs the automatic checks and returns
// one finished response per checklist item.
export async function buildResponses(answers) {
  const inputs = answers && typeof answers === 'object' ? answers : {};
  const fields = {};
  for (const check of CHECKLIST) {
    const problem = findProblem(check, inputs[check.id]);
    if (problem) fields[check.id] = problem;
  }
  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'Some checks still need an answer or proof.', fields);
  }
  return Promise.all(CHECKLIST.map((check) => buildResponse(check, inputs[check.id])));
}
