import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as assessments from '../controllers/assessmentController.js';
import { getDashboard } from '../controllers/dashboardController.js';
import * as projects from '../controllers/projectController.js';
import { CHECKLIST } from '../services/checklist.js';

const router = Router();

// Each assessment makes outside requests, so one visitor cannot send many.
const assessmentLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  message: { message: 'Too many assessments at once. Wait a minute and try again.' },
});

router.get('/health', (req, res) => res.json({ status: 'ok' }));
router.get('/checklist', (req, res) => res.json(CHECKLIST));
router.get('/dashboard', getDashboard);

router.route('/projects').get(projects.listProjects).post(projects.createProject);
router
  .route('/projects/:id')
  .get(projects.getProject)
  .put(projects.updateProject)
  .delete(projects.deleteProject);

router.route('/assessments').get(assessments.listAssessments).post(assessmentLimit, assessments.createAssessment);
// "compare" must come before ":id", or Express would read it as an ID.
router.get('/assessments/compare', assessments.compare);
router.get('/assessments/:id', assessments.getAssessment);

export default router;
