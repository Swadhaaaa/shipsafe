import { today } from '../lib/format.js';

const MAX_FILE_SIZE = 150 * 1024;

// The proof a check asks for. "check.evidence" comes from the server's checklist.
export default function Evidence({ check, answer, onChange, error }) {
  const errorId = `${check.id}-error`;
  const shared = { className: 'field font-normal', 'aria-invalid': !!error, 'aria-describedby': error ? errorId : undefined };

  async function readFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) onChange({ value: '', fileError: 'That file is too large to be a package.json.' });
    else onChange({ value: await file.text(), fileError: '' });
  }

  return (
    <div className="mt-4 grid gap-3">
      {check.evidence === 'url' && (
        <label className="grid gap-1 font-semibold">
          {check.prompt}
          <input
            type="url" placeholder="https://api.example.com/health"
            value={answer.value ?? ''} onChange={(event) => onChange({ value: event.target.value })} {...shared}
          />
          <span className="text-sm font-normal text-muted">ShipSafe will call this address and expects a 2xx status.</span>
        </label>
      )}

      {check.evidence === 'packageJson' && (
        <>
          <label className="grid gap-1 font-semibold">
            Choose your package.json
            <input
              type="file" accept=".json,application/json" onChange={readFile}
              className="font-normal file:mr-3 file:rounded-md file:border file:border-solid file:border-ink/30 file:bg-transparent file:px-4 file:py-1.5 file:font-semibold"
            />
            {answer.fileError && <span className="error">{answer.fileError}</span>}
          </label>
          <label className="grid gap-1 font-semibold">
            Or paste it here
            <textarea
              rows="4" spellCheck="false" placeholder='{ "dependencies": { "express": "^5.0.0" } }'
              value={answer.value ?? ''} onChange={(event) => onChange({ value: event.target.value })} {...shared}
            />
            <span className="text-sm font-normal text-muted">
              Package names and versions are looked up in OSV.dev, a public vulnerability database.
            </span>
          </label>
        </>
      )}

      {(check.evidence === 'note' || check.evidence === 'noteAndDate') && (
        <label className="grid gap-1 font-semibold">
          {check.prompt}
          <textarea
            rows="2" maxLength="500"
            value={answer.note ?? ''} onChange={(event) => onChange({ note: event.target.value })} {...shared}
          />
        </label>
      )}

      {check.evidence === 'noteAndDate' && (
        <label className="grid justify-start gap-1 font-semibold">
          When was it taken?
          <input
            type="date" max={today()} value={answer.date ?? ''}
            onChange={(event) => onChange({ date: event.target.value })} {...shared}
          />
          <span className="text-sm font-normal text-muted">Backups older than 7 days do not count.</span>
        </label>
      )}

      {error && <p id={errorId} className="error">{error}</p>}
    </div>
  );
}
