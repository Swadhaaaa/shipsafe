import { checkDependencies } from './dependencies.js';
import { checkHealth } from './health.js';

// Checks that ShipSafe runs itself. Each one takes the evidence the user gave
// and returns { passed, detail }. Any check not listed here is manual.
export const automaticChecks = {
  health: checkHealth,
  dependencies: checkDependencies,
};
