import { Link, useParams } from 'react-router-dom';
import Loading from '../components/Loading.jsx';
import Sea from '../components/Sea.jsx';
import Ship from '../components/Ship.jsx';
import Status from '../components/Status.jsx';
import { getAssessment, getChecklist } from '../lib/api.js';
import { toCompartments } from '../lib/compartments.js';
import { formatDate, plural } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

function getHeadline({ status, criticalBlockers }) {
  if (status === 'Blocked') return `Blocked by ${plural(criticalBlockers.length, 'critical check')}`;
  if (status === 'Ready for review') return 'Ready for a final review';
  if (status === 'Needs attention') return 'Afloat, but needs attention';
  return 'High risk: do not deploy yet';
}

function getOutcome(response) {
  if (response.answer === 'not_applicable') return 'Does not apply';
  if (response.verified) return 'Verified by ShipSafe';
  if (response.completed) return 'Done, on your word';
  return response.answer === 'done' ? 'Did not pass' : 'Not done';
}

function IssueList({ title, issues }) {
  if (issues.length === 0) return null;
  return (
    <section>
      <h2 className="display text-2xl">{title}</h2>
      <ul className="mt-4 grid gap-5">
        {issues.map((issue) => (
          <li key={issue.checkId}>
            <h3 className="text-lg font-bold">{issue.checkName}</h3>
            <p className="text-muted">{issue.risk}</p>
            <p>{issue.action}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Result() {
  const { id } = useParams();
  const { data, error, reload } = useLoad(() => Promise.all([getAssessment(id), getChecklist()]), id);
  if (!data) return <Loading error={error} onRetry={reload} />;

  const [assessment, checklist] = data;
  const { projectId: project, criticalBlockers, recommendations, checklistResponses } = assessment;
  const blockerIds = criticalBlockers.map((issue) => issue.checkId);
  const otherIssues = recommendations.filter((issue) => !blockerIds.includes(issue.checkId));

  return (
    <>
      <div className="wrap pt-6 pb-8">
        {project && <Link to={`/projects/${project._id}`} className="link">Back to {project.name}</Link>}
        <div className="mt-4 flex flex-wrap items-end justify-between gap-8">
          <div>
            <h1 className="display max-w-2xl text-4xl sm:text-5xl">{getHeadline(assessment)}</h1>
            <p className="mt-3 text-muted">Assessed for {assessment.environment} on {formatDate(assessment.createdAt)}</p>
          </div>
          <dl className="flex gap-10">
            <div>
              <dt className="text-muted">Readiness</dt>
              <dd className="display text-5xl tabular-nums">{assessment.readinessScore}<span className="text-2xl">/100</span></dd>
            </div>
            <div>
              <dt className="text-muted">Verified by ShipSafe</dt>
              <dd className="display text-5xl tabular-nums">{assessment.verifiedPercent}<span className="text-2xl">%</span></dd>
            </div>
          </dl>
        </div>
      </div>

      <Sea shipWidth="min(820px, 94vw)">
        <div className="flex flex-col items-center pb-7">
          <Ship name={project?.name ?? 'Deleted project'} status={assessment.status} compartments={toCompartments(checklist, checklistResponses)} showLabels />
          <p className="ship-caption max-w-prose px-5 text-center">
            White compartments were verified by ShipSafe, grey ones rest on your word, and the flooded ones are missing.
          </p>
        </div>
      </Sea>

      <div className="wrap grid gap-12 pt-10 lg:grid-cols-2">
        <div className="grid content-start gap-10">
          <IssueList title="Fix before you deploy" issues={criticalBlockers} />
          <IssueList title={criticalBlockers.length > 0 ? 'Then improve' : 'Worth fixing'} issues={otherIssues} />
          {recommendations.length === 0 && <p className="text-lg">Nothing is missing. Ask a teammate for a final review, then deploy.</p>}
          <p className="max-w-prose text-muted">
            The score shows how prepared you are. It does not guarantee that the deployment is safe.
          </p>
        </div>

        <section>
          <div className="flex items-center justify-between gap-4">
            <h2 className="display text-2xl">All checks</h2>
            <Status value={assessment.status} />
          </div>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {checklistResponses.map((response) => (
              <li key={response.checkId} className="py-3.5">
                <div className="flex justify-between gap-4">
                  <span className="font-semibold">{response.checkName}</span>
                  <span className="shrink-0 text-muted tabular-nums">
                    {response.answer === 'not_applicable' ? 'Not counted' : `${response.completed ? response.weight : 0}/${response.weight}`}
                  </span>
                </div>
                <p className={response.completed || response.answer === 'not_applicable' ? 'text-muted' : 'text-port'}>{getOutcome(response)}</p>
                {response.note && <p className="break-words">{response.note}</p>}
                {response.detail && <p className="break-words">{response.detail}</p>}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
