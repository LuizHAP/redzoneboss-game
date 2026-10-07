import { loadEnvironment } from './loadEnvironment';

// ESM evaluates every import before the importing module's body, and some modules read
// process.env when they load. Importing this file first gets the settings in before them.
loadEnvironment();
