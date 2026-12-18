import { Link, useParams, useSearchParams } from 'react-router-dom';
import Loading from '../components/Loading.jsx';
import Sea from '../components/Sea.jsx';
import Ship from '../components/Ship.jsx';
import { compareAssessments, getChecklist } from '../lib/api.js';
import { toCompartments } from '../lib/compartments.js';
import { formatDate, plural } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

function getHeadline(difference) {
  if (difference > 0) return `Riding ${plural(difference, 'point')} higher`;
  if (difference < 0) return `Sitting ${plural(-difference, 'point')} lower`;
  return 'The score has not changed';
}

function CheckList({ title, checks, empty }) {
  return (
    <section>
      <h2 className="display text-2xl">{title}</h2>
      {checks.length === 0 ? (
        <p className="mt-3 text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {checks.map((check) => <li key={check.checkId} className="py-2.5">{check.checkName}</li>)}
        </ul>
      )}
    </section>
  );
}

export default function Compare() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const from = params.get('from');
  const to = params.get('to');
  const { data, error, reload } = useLoad(
    () => Promise.all([compareAssessments(from, to), getChecklist()]),
    `${from}-${to}`
  );
  if (!data) return <Loading error={error} onRetry={reload} />;

  const [result, checklist] = data;
  const name = result.current.projectId?.name ?? 'Project';

  return (
    <>
      <div className="wrap pt-6 pb-8">
        <Link to={`/projects/${id}`} className="link">Back to {name}</Link>
        <h1 className="display mt-4 text-4xl sm:text-5xl">{getHeadline(result.scoreDifference)}</h1>
        <p className="mt-3 text-lg text-muted">
          {name} went from {result.previousScore} to {result.currentScore} out of 100.
        </p>
      </div>

      <Sea shipWidth="min(540px, 44vw)">
        <div className="flex justify-center gap-[3vw] pb-8">
          {[['Before', result.previous], ['After', result.current]].map(([label, assessment]) => (
            <div key={label}>
              <Ship name={name} status={assessment.status} compartments={toCompartments(checklist, assessment.checklistResponses)} />
              <div className="ship-caption w-(--ship-w) px-2">
                <p className="display text-xl sm:text-2xl">{label}: {assessment.readinessScore}/100</p>
                <p>{assessment.status}, {formatDate(assessment.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      </Sea>

      <div className="wrap grid gap-10 pt-10 md:grid-cols-3">
        <CheckList title="Newly completed" checks={result.newlyCompleted} empty="No new checks were completed." />
        <CheckList title="No longer passing" checks={result.newlyBroken} empty="Nothing went backwards." />
        <CheckList title="Still to fix" checks={result.remainingIssues} empty="Nothing is left to fix." />
      </div>
    </>
  );
}
