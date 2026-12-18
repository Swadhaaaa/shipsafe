import { useState } from 'react';
import { createProject, readError, updateProject } from '../lib/api.js';
import Dialog from './Dialog.jsx';

const ENVIRONMENTS = ['Development', 'Staging', 'Production'];

// Creates a project, or edits one when "project" is given.
export default function ProjectForm({ project, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: project?.name ?? '',
    description: project?.description ?? '',
    technologies: project?.technologies.join(', ') ?? '',
    environment: project?.environment ?? 'Production',
  });
  const [error, setError] = useState({ message: '', fields: {} });
  const [isSaving, setIsSaving] = useState(false);

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function save(event) {
    event.preventDefault();
    setIsSaving(true);
    const data = { ...form, technologies: form.technologies.split(',').map((item) => item.trim()).filter(Boolean) };
    try {
      onSaved(project ? await updateProject(project._id, data) : await createProject(data));
    } catch (failure) {
      setError(readError(failure));
      setIsSaving(false);
    }
  }

  return (
    <Dialog title={project ? 'Edit project' : 'New project'} onClose={onClose}>
      <form onSubmit={save} noValidate className="mt-5 grid gap-4">
        <label className="grid gap-1 font-semibold">
          Name
          <input name="name" value={form.name} onChange={change} className="field font-normal" aria-invalid={!!error.fields.name} />
          {error.fields.name && <span className="error">{error.fields.name}</span>}
        </label>
        <label className="grid gap-1 font-semibold">
          What does it do?
          <textarea name="description" rows="2" value={form.description} onChange={change} className="field font-normal" aria-invalid={!!error.fields.description} />
          {error.fields.description && <span className="error">{error.fields.description}</span>}
        </label>
        <label className="grid gap-1 font-semibold">
          Technologies, separated by commas
          <input name="technologies" value={form.technologies} onChange={change} placeholder="React, Node.js, MongoDB" className="field font-normal" />
        </label>
        <fieldset>
          <legend className="font-semibold">Where are you deploying?</legend>
          <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
            {ENVIRONMENTS.map((item) => (
              <label key={item} className="inline-flex items-center gap-2">
                <input type="radio" name="environment" value={item} checked={form.environment === item} onChange={change} className="size-4 accent-ink" />
                {item}
              </label>
            ))}
          </div>
          {form.environment === 'Development' && (
            <p className="mt-1 text-sm text-muted">In Development, missing critical checks warn you but never block.</p>
          )}
        </fieldset>
        {error.message && <p role="alert" className="error">{error.message}</p>}
        <div className="mt-2 flex gap-3">
          <button className="btn btn-primary" disabled={isSaving}>{project ? 'Save changes' : 'Create project'}</button>
          <button type="button" className="btn btn-quiet" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Dialog>
  );
}
