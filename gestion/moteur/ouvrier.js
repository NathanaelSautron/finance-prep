/* finance-prep · gestion/moteur/ouvrier.js : Web Worker des calculs longs */
import { TASKS } from "./taches.js";
self.onmessage = ({ data: { id, name, input } }) => self.postMessage({ id, output: TASKS[name](input) });
