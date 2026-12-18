const OSV_URL = 'https://api.osv.dev/v1/querybatch';
const MAX_PACKAGES = 200;
const EXACT_OR_SIMPLE_RANGE = /^[\^~]?v?(\d+\.\d+\.\d+(?:-[\w.]+)?)$/;

// Reads "^4.18.2" as 4.18.2, the lowest version that range allows.
export function readPackages(packageJson) {
  const packages = [];
  const skipped = [];
  for (const [name, range] of Object.entries(packageJson.dependencies ?? {})) {
    const version = String(range).trim().match(EXACT_OR_SIMPLE_RANGE)?.[1];
    if (version) packages.push({ name, version });
    else skipped.push(name);
  }
  return { packages, skipped };
}

// Asks OSV.dev, a free public vulnerability database, about every package.
async function findVulnerabilities(packages, fetchFn) {
  const response = await fetchFn(OSV_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      queries: packages.map(({ name, version }) => ({ package: { name, ecosystem: 'npm' }, version })),
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`OSV answered with ${response.status}`);
  const { results } = await response.json();
  if (results?.length !== packages.length) throw new Error('OSV returned an incomplete answer');
  return results;
}

// fetchFn can be replaced in tests, so they never depend on the internet.
export async function checkDependencies(text, { fetchFn = fetch } = {}) {
  let packageJson;
  try {
    packageJson = JSON.parse(text);
  } catch {
    return { passed: false, detail: 'That file is not valid JSON.' };
  }
  if (packageJson === null || typeof packageJson !== 'object' || Array.isArray(packageJson)) {
    return { passed: false, detail: 'That does not look like a package.json file.' };
  }

  const { packages, skipped } = readPackages(packageJson);
  if (packages.length === 0) {
    return { passed: false, detail: 'No dependencies with a readable version were found.' };
  }
  if (packages.length > MAX_PACKAGES) {
    return { passed: false, detail: `ShipSafe can scan up to ${MAX_PACKAGES} packages at a time.` };
  }

  let results;
  try {
    results = await findVulnerabilities(packages, fetchFn);
  } catch {
    return { passed: false, detail: 'The vulnerability database could not be reached, so nothing was verified. Try again.' };
  }

  const vulnerable = packages.filter((_, index) => results[index].vulns?.length > 0);
  const skippedText = skipped.length ? ` Not scanned: ${skipped.join(', ')}.` : '';
  if (vulnerable.length === 0) {
    return { passed: true, detail: `Packages scanned: ${packages.length}. No known vulnerabilities.${skippedText}` };
  }
  const names = vulnerable.map(({ name, version }) => `${name} ${version}`).join(', ');
  return {
    passed: false,
    detail: `Packages with known vulnerabilities: ${vulnerable.length} of ${packages.length} (${names}).${skippedText}`,
  };
}
