export const STATUS_COLORS = {
  'Ready for review': '#1a7553',
  'Needs attention': '#f2b632',
  'High risk': '#b92d23',
  Blocked: '#b92d23',
};

// A signal flag and a word, so the status never depends on colour alone.
export default function Status({ value }) {
  return (
    <span className="inline-flex items-center gap-2 font-semibold whitespace-nowrap">
      <svg viewBox="0 0 16 14" className="h-3.5 w-4" aria-hidden="true">
        <path d="M1 0v14" stroke="#0e3147" strokeWidth="2" />
        <path d="M2 1l13 4.5L2 10Z" fill={STATUS_COLORS[value] ?? '#8fabb8'} />
      </svg>
      {value ?? 'Not assessed'}
    </span>
  );
}
