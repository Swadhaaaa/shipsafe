// Shown while a page waits for data, or when the request failed.
export default function Loading({ error, onRetry }) {
  return (
    <div className="wrap py-16" role={error ? 'alert' : 'status'}>
      {error ? (
        <>
          <p className="max-w-prose text-lg">{error}</p>
          <button type="button" className="btn btn-primary mt-5" onClick={onRetry}>Try again</button>
        </>
      ) : (
        <p className="text-muted">Loading…</p>
      )}
    </div>
  );
}
