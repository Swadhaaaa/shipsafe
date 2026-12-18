import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Loading from '../components/Loading.jsx';
import ProjectForm from '../components/ProjectForm.jsx';
import Sea from '../components/Sea.jsx';
import Ship from '../components/Ship.jsx';
import Status from '../components/Status.jsx';
import { getChecklist, getDashboard } from '../lib/api.js';
import { toCompartments } from '../lib/compartments.js';
import { formatDate, plural } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

function getHeadline({ totalProjects, totalAssessments, needsAttention }) {
  if (totalProjects === 0) return 'Catch deployment mistakes before they reach production';
  if (totalAssessments === 0) return 'Run your first assessment to see what floats';
  if (needsAttention === 0) return 'Every assessed project is ready for review';
  return `${plural(needsAttention, 'project')} ${needsAttention === 1 ? 'is' : 'are'} not ready to ship`;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);
  const { data, error, reload } = useLoad(() => Promise.all([getDashboard(), getChecklist()]), 'dashboard');
  if (!data) return <Loading error={error} onRetry={reload} />;

  const [dashboard, checklist] = data;
  const figures = [
    ['Projects', dashboard.totalProjects],
    ['Assessments', dashboard.totalAssessments],
    ['Average readiness', dashboard.averageScore === null ? 'None yet' : `${dashboard.averageScore}/100`],
    ['Need attention', dashboard.needsAttention],
  ];

  return (
    <>
      <div className="wrap flex flex-wrap items-end justify-between gap-6 pt-6 pb-10">
        <div>
          <h1 className="display max-w-3xl text-4xl sm:text-5xl">{getHeadline(dashboard)}</h1>
          <p className="mt-4 max-w-prose text-lg text-muted">
            Each ship is a project, and each compartment is a deployment check. Missing checks flood, so the lowest ship needs you most.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setIsCreating(true)}>New project</button>
      </div>

      <Sea shipWidth="clamp(240px, 20.5vw, 330px)">
        <ul className="harbour flex gap-6 overflow-x-auto px-5 pb-8 sm:px-8 xl:px-[max(2rem,calc((100vw-72rem)/2+2rem))]">
          {dashboard.projects.map((project) => (
            <li key={project._id} className="shrink-0">
              <Link to={`/projects/${project._id}`} className="group block rounded-lg">
                <Ship
                  name={project.name}
                  status={project.latestAssessment?.status}
                  compartments={toCompartments(checklist, project.latestAssessment?.checklistResponses)}
                />
                <div className="ship-caption w-(--ship-w) px-2 pb-2">
                  <p className="display truncate text-xl group-hover:underline">{project.name}</p>
                  <p>
                    {project.latestAssessment
                      ? `${project.latestAssessment.readinessScore}/100, ${project.latestAssessment.status.toLowerCase()}`
                      : 'Not assessed yet'}
                  </p>
                </div>
              </Link>
            </li>
          ))}
          {dashboard.projects.length === 0 && (
            <li className="shrink-0">
              <Ship name="Your project" compartments={toCompartments(checklist)} />
              <p className="ship-caption px-2 pb-2 text-lg">Create a project to put your first ship in the water.</p>
            </li>
          )}
        </ul>
      </Sea>

      <div className="wrap">
        <dl className="grid grid-cols-2 gap-6 py-10 sm:grid-cols-4">
          {figures.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted">{label}</dt>
              <dd className="display text-3xl">{value}</dd>
            </div>
          ))}
        </dl>

        {dashboard.recentAssessments.length > 0 && (
          <section>
            <h2 className="display text-2xl">Recent assessments</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {dashboard.recentAssessments.map((item) => (
                <li key={item._id}>
                  <Link
                    to={`/assessments/${item._id}`}
                    className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 py-3.5 hover:bg-paint/70 sm:grid-cols-[1fr_11rem_6rem_7rem] sm:px-3"
                  >
                    <span className="font-semibold">{item.projectId?.name ?? 'Deleted project'}</span>
                    <Status value={item.status} />
                    <span className="tabular-nums">{item.readinessScore}/100</span>
                    <span className="text-right text-muted sm:text-left">{formatDate(item.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {isCreating && (
        <ProjectForm onClose={() => setIsCreating(false)} onSaved={(project) => navigate(`/projects/${project._id}`)} />
      )}
    </>
  );
}
