/// <reference lib="webworker" />
// Web Worker: runs the quadgram hill-climbing substitution attack and streams
// best-so-far results back to the client.

import { substitutionBreak } from "./ciphers/substitution";
import { loadQuadgrams } from "./quadgrams";

self.onmessage = async (e: MessageEvent) => {
  const { ciphertext, baseUrl } = e.data as { ciphertext: string; baseUrl: string };
  try {
    const model = await loadQuadgrams(baseUrl);
    let lastPost = 0;
    const result = substitutionBreak(ciphertext, model, {
      onProgress: (best) => {
        // Throttle progress posts so message passing doesn't dominate runtime.
        const now = performance.now();
        if (now - lastPost > 120) {
          lastPost = now;
          (self as unknown as Worker).postMessage({ type: "progress", result: best });
        }
      },
    });
    (self as unknown as Worker).postMessage({ type: "done", result });
  } catch (err) {
    (self as unknown as Worker).postMessage({
      type: "error",
      message: err instanceof Error ? err.message : String(err),
    });
  }
};
