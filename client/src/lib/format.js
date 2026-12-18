const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const formatDate = (value) => dateFormat.format(new Date(value));
export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

// Today in the user's own time zone, as YYYY-MM-DD for date inputs.
export function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
