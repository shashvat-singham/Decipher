// Thin client around the substitution-solver Web Worker. Runs the hill-climb
// off the main thread so the UI stays responsive and can stream best-so-far.

import type { SubstitutionBreakResult } from "./ciphers/substitution";

export interface SolverHandle {
  cancel: () => void;
}

export function runSubstitutionSolver(
  ciphertext: string,
  handlers: {
    onProgress?: (best: SubstitutionBreakResult) => void;
    onDone: (result: SubstitutionBreakResult) => void;
    onError: (message: string) => void;
  }
): SolverHandle {
  const worker = new Worker(new URL("./solver.worker.ts", import.meta.url));
  worker.onmessage = (e: MessageEvent) => {
    const msg = e.data;
    if (msg.type === "progress") handlers.onProgress?.(msg.result);
    else if (msg.type === "done") {
      handlers.onDone(msg.result);
      worker.terminate();
    } else if (msg.type === "error") {
      handlers.onError(msg.message);
      worker.terminate();
    }
  };
  worker.onerror = (e) => {
    handlers.onError(e.message || "Solver worker crashed");
    worker.terminate();
  };
  worker.postMessage({ ciphertext, baseUrl: window.location.origin });
  return { cancel: () => worker.terminate() };
}
