import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Dialog from '../components/Dialog.jsx';
import Loading from '../components/Loading.jsx';
import ProjectForm from '../components/ProjectForm.jsx';
import Sea from '../components/Sea.jsx';
import Ship from '../components/Ship.jsx';
import Status, { STATUS_COLORS } from '../components/Status.jsx';
import { deleteProject, getAssessments, getChecklist, getProject, readError } from '../lib/api.js';
import { toCompartments } from '../lib/compartments.js';
import { formatDate, plural } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

export default function Project() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [openDialog, setOpenDialog] = useState(null);
  const [selected, setSelected] = useState([]);
  const [deleteError, setDeleteError] = useState('');
  const { data, error, reload } = useLoad(
    () => Promise.all([getProject(id), getAssessments(id), getChecklist()]),
    id
  );
  if (!data) return <Loading error={error} onRetry={reload} />;

  const [project, assessments, checklist] = data;
  const latest = assessments[0];

  // Keeps the two most recent choices, because a comparison needs exactly two.
  const toggle = (assessmentId) =>
    setSelected((current) =>
      current.includes(assessmentId)
        ? current.filter((item) => item !== assessmentId)
        : [...current, assessmentId].slice(-2)
    );

  async function remove() {
    try {
      await deleteProject(id);
      navigate('/');
    } catch (failure) {
      setDeleteError(readError(failure).message);
    }
  }

  return (
    <>
      <div className="wrap flex flex-wrap items-end justify-between gap-6 pt-6 pb-8">
        <div className="min-w-0">
          <h1 className="display text-4xl break-words sm:text-5xl">{project.name}</h1>
          {project.description && <p className="mt-3 max-w-prose text-lg text-muted">{project.description}</p>}
          <p className="mt-2 text-muted">
            Deploying to {project.environment}
            {project.technologies.length > 0 && `, built with ${project.technologies.join(', ')}`}. Created {formatDate(project.createdAt)}.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to={`/projects/${id}/assess`} className="btn btn-primary">New assessment</Link>
          <button type="button" className="btn btn-quiet" onClick={() => setOpenDialog('edit')}>Edit</button>
          <button type="button" className="btn btn-quiet" onClick={() => setOpenDialog('delete')}>Delete</button>
        </div>
      </div>

      <Sea shipWidth="min(760px, 94vw)">
        <div className="flex flex-col items-center pb-8">
          <Ship name={project.name} status={latest?.status} compartments={toCompartments(checklist, latest?.checklistResponses)} showLabels />
          <p className="ship-caption px-5 text-center text-lg">
            {latest
              ? `${latest.readinessScore}/100 on ${formatDate(latest.createdAt)}, ${latest.status.toLowerCase()}`
              : 'Every compartment is still open. Run an assessment to see which ones hold.'}
          </p>
        </div>
      </Sea>

      {assessments.length > 0 && (
        <section className="wrap pt-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="display text-2xl">Assessment history</h2>
            {assessments.length > 1 && (
              <button
                type="button"
                className="btn btn-quiet"
                disabled={selected.length !== 2}
                onClick={() => navigate(`/projects/${id}/compare?from=${selected[0]}&to=${selected[1]}`)}
              >
                {selected.length === 2 ? 'Compare these two' : 'Select two to compare'}
              </button>
            )}
          </div>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {assessments.map((item) => (
              <li key={item._id} className="flex items-center gap-4 py-3.5">
                {assessments.length > 1 && (
                  <input
                    type="checkbox"
                    className="size-5 shrink-0 accent-ink"
                    checked={selected.includes(item._id)}
                    onChange={() => toggle(item._id)}
                    aria-label={`Compare the assessment from ${formatDate(item.createdAt)}, score ${item.readinessScore}`}
                  />
                )}
                <Link
                  to={`/assessments/${item._id}`}
                  className="grid flex-1 grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1.5 hover:bg-paint/70 sm:grid-cols-[7rem_11rem_1fr_4.5rem]"
                >
                  <span>{formatDate(item.createdAt)}</span>
                  <Status value={item.status} />
                  <span className="h-2.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${item.readinessScore}%`, backgroundColor: STATUS_COLORS[item.status] }}
                    />
                  </span>
                  <span className="text-right tabular-nums">{item.readinessScore}/100</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {openDialog === 'edit' && (
        <ProjectForm
          project={project}
          onClose={() => setOpenDialog(null)}
          onSaved={() => {
            setOpenDialog(null);
            reload();
          }}
        />
      )}
      {openDialog === 'delete' && (
        <Dialog title={`Delete ${project.name}?`} onClose={() => setOpenDialog(null)}>
          <p className="mt-3">
            This also deletes {plural(assessments.length, 'assessment')}. You cannot undo this.
          </p>
          {deleteError && <p role="alert" className="error mt-3">{deleteError}</p>}
          <div className="mt-6 flex gap-3">
            <button type="button" className="btn btn-danger" onClick={remove}>Delete project</button>
            <button type="button" className="btn btn-quiet" onClick={() => setOpenDialog(null)}>Keep project</button>
          </div>
        </Dialog>
      )}
    </>
  );
}
