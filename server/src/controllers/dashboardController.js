import Assessment from '../models/Assessment.js';
import Project from '../models/Project.js';

// The dashboard judges each project by its latest assessment only.
export async function getDashboard(req, res) {
  const [projects, totalAssessments, latest, recentAssessments] = await Promise.all([
    Project.find().sort({ createdAt: -1 }).lean(),
    Assessment.countDocuments(),
    Assessment.aggregate([
      { $sort: { createdAt: -1 } },
      { $group: { _id: '$projectId', assessment: { $first: '$$ROOT' } } },
    ]),
    Assessment.find().sort({ createdAt: -1 }).limit(6).populate('projectId', 'name'),
  ]);

  const latestByProject = new Map(latest.map((group) => [String(group._id), group.assessment]));
  const assessments = [...latestByProject.values()];
  const scoreTotal = assessments.reduce((total, item) => total + item.readinessScore, 0);

  res.json({
    totalProjects: projects.length,
    totalAssessments,
    averageScore: assessments.length ? Math.round(scoreTotal / assessments.length) : null,
    needsAttention: assessments.filter((item) => item.status !== 'Ready for review').length,
    projects: projects.map((project) => ({
      ...project,
      latestAssessment: latestByProject.get(String(project._id)) ?? null,
    })),
    recentAssessments,
  });
}
