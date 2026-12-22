/* A worker thread that plans one referee kick (js/referee/scenarios.js planKick), so tests/referee.test.mjs can plan all of
   them at once: one after another they take a minute. */
import {parentPort, workerData} from 'node:worker_threads';
import {KICKS, planKick} from '../../js/referee/scenarios.js';

parentPort.postMessage(planKick(KICKS.find(k => k.name === workerData).args));
