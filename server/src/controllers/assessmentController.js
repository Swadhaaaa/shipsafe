import { HttpError } from '../middleware/errorHandler.js';
import Assessment from '../models/Assessment.js';
import { compareAssessments } from '../services/compare.js';
import { buildResponses } from '../services/responses.js';
import { evaluateReadiness } from '../services/scoring.js';
import { findProject } from './projectController.js';

// populate() replaces projectId with { _id, name }, so pages can show the name.
async function findAssessment(id) {
  const assessment = await Assessment.findById(id).populate('projectId', 'name');
  if (!assessment) throw new HttpError(404, 'This assessment does not exist.');
  return assessment;
}

export async function createAssessment(req, res) {
  const { projectId, answers } = req.body ?? {};
  if (typeof projectId !== 'string') throw new HttpError(400, 'Choose a project to assess.');
  const project = await findProject(projectId);
  const checklistResponses = await buildResponses(answers);
  const assessment = await Assessment.create({
    projectId: project._id,
    environment: project.environment,
    checklistResponses,
    ...evaluateReadiness(checklistResponses, project.environment),
  });
  res.status(201).json(assessment);
}

export async function listAssessments(req, res) {
  const { projectId } = req.query;
  if (projectId !== undefined && typeof projectId !== 'string') throw new HttpError(400, 'That ID is not valid.');
  const filter = projectId ? { projectId } : {};
  res.json(await Assessment.find(filter).sort({ createdAt: -1 }).limit(100));
}

export async function getAssessment(req, res) {
  res.json(await findAssessment(req.params.id));
}

export async function compare(req, res) {
  const { from, to } = req.query;
  if (typeof from !== 'string' || typeof to !== 'string') throw new HttpError(400, 'Choose two assessments to compare.');
  if (from === to) throw new HttpError(400, 'Choose two different assessments.');

  const [first, second] = await Promise.all([findAssessment(from), findAssessment(to)]);
  if (String(first.projectId?._id) !== String(second.projectId?._id)) {
    throw new HttpError(400, 'Both assessments must belong to the same project.');
  }
  const [previous, current] = [first, second].sort((a, b) => a.createdAt - b.createdAt);
  res.json({ previous, current, ...compareAssessments(previous, current) });
}
