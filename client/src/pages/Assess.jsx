import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Evidence from '../components/Evidence.jsx';
import Loading from '../components/Loading.jsx';
import Sea from '../components/Sea.jsx';
import Ship from '../components/Ship.jsx';
import { createAssessment, getChecklist, getProject, readError } from '../lib/api.js';
import { toCompartments } from '../lib/compartments.js';
import { useLoad } from '../lib/useLoad.js';

const ANSWERS = [
  ['done', 'Done'],
  ['not_done', 'Not done'],
  ['not_applicable', 'Does not apply'],
];

export default function Assess() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [answers, setAnswers] = useState({});
  const [error, setError] = useState({ message: '', fields: {} });
  const [isRunning, setIsRunning] = useState(false);
  const { data, error: loadError, reload } = useLoad(() => Promise.all([getProject(id), getChecklist()]), id);
  if (!data) return <Loading error={loadError} onRetry={reload} />;

  const [project, checklist] = data;
  const answeredCount = checklist.filter((check) => answers[check.id]?.answer).length;

  // A preview for the ship only. The server decides the real result.
  const draft = Object.entries(answers).map(([checkId, { answer }]) => ({ checkId, answer, completed: answer === 'done' }));

  function change(checkId, changes) {
    setAnswers((current) => ({ ...current, [checkId]: { ...current[checkId], ...changes } }));
    setError((current) => ({ ...current, fields: { ...current.fields, [checkId]: undefined } }));
  }

  async function run(event) {
    event.preventDefault();
    setIsRunning(true);
    setError({ message: '', fields: {} });
    try {
      const assessment = await createAssessment({ projectId: id, answers });
      navigate(`/assessments/${assessment._id}`);
    } catch (failure) {
      const problem = readError(failure);
      setError(problem);
      setIsRunning(false);
      const firstProblem = checklist.find((check) => problem.fields[check.id]);
      if (firstProblem) document.getElementById(`check-${firstProblem.id}`).scrollIntoView({ block: 'center' });
    }
  }

  return (
    <div className="wrap pt-6">
      <Link to={`/projects/${id}`} className="link">Back to {project.name}</Link>
      <h1 className="display mt-4 text-4xl sm:text-5xl">What can you prove?</h1>
      <p className="mt-3 max-w-prose text-lg text-muted">
        Answer all eight checks. ShipSafe tests the health address and your packages itself, and asks for a short note on the rest.
      </p>

      <form onSubmit={run} noValidate className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_24rem]">
        <ol className="divide-y divide-line border-y border-line">
          {checklist.map((check) => {
            const answer = answers[check.id] ?? {};
            const problem = error.fields[check.id];
            return (
              <li key={check.id} id={`check-${check.id}`} className="py-6">
                <fieldset>
                  <legend className="display text-xl">{check.name}</legend>
                  <p className="mt-1 text-muted">
                    Worth {check.weight} points.
                    {check.critical && project.environment !== 'Development' && ' Blocks deployment if missing.'}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {ANSWERS.filter(([value]) => value !== 'not_applicable' || check.canSkip).map(([value, label]) => (
                      <label
                        key={value}
                        className="rounded-md border border-ink/30 px-4 py-1.5 font-semibold hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-paint has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-buoy"
                      >
                        <input
                          type="radio" name={check.id} value={value} className="sr-only"
                          checked={answer.answer === value} onChange={() => change(check.id, { answer: value })}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                  {answer.answer === 'done' ? (
                    <Evidence check={check} answer={answer} error={problem} onChange={(changes) => change(check.id, changes)} />
                  ) : (
                    problem && <p className="error mt-3">{problem}</p>
                  )}
                </fieldset>
              </li>
            );
          })}
        </ol>

        <aside className="lg:sticky lg:top-6">
          <div className="overflow-hidden rounded-xl bg-[#cfdde2] pt-4">
            <Sea shipWidth="min(24rem, calc(100vw - 2.5rem))">
              <Ship name={project.name} compartments={toCompartments(checklist, draft)} />
              <p className="ship-caption px-6 pb-5">{answeredCount} of {checklist.length} answered</p>
            </Sea>
          </div>
          {error.message && <p role="alert" className="error mt-4">{error.message}</p>}
          <button className="btn btn-primary mt-4 w-full" disabled={isRunning}>
            {isRunning ? 'Testing your answers…' : 'Run assessment'}
          </button>
        </aside>
      </form>
    </div>
  );
}
