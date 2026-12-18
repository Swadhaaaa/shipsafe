import { HttpError } from '../middleware/errorHandler.js';
import Assessment from '../models/Assessment.js';
import Project from '../models/Project.js';

const pickFields = ({ name, description, technologies, environment } = {}) => ({
  name,
  description,
  technologies,
  environment,
});

export async function findProject(id) {
  const project = await Project.findById(id);
  if (!project) throw new HttpError(404, 'This project does not exist.');
  return project;
}

export async function createProject(req, res) {
  const project = await Project.create(pickFields(req.body));
  res.status(201).json(project);
}

export async function listProjects(req, res) {
  res.json(await Project.find().sort({ createdAt: -1 }));
}

export async function getProject(req, res) {
  res.json(await findProject(req.params.id));
}

export async function updateProject(req, res) {
  const project = await findProject(req.params.id);
  project.set(pickFields(req.body));
  res.json(await project.save());
}

export async function deleteProject(req, res) {
  const project = await findProject(req.params.id);
  await Assessment.deleteMany({ projectId: project._id });
  await project.deleteOne();
  res.status(204).end();
}
