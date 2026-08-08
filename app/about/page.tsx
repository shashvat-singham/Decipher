import Link from "next/link";

export const metadata = {
  title: "About",
  description:
    "The story behind Decipher — from a set of CS641 cryptography assignments to an interactive cryptanalysis workbench running entirely in the browser.",
};

const TECHNIQUES = [
  {
    name: "Index of coincidence",
    body: "Measures how often two randomly drawn letters match. English sits near 0.067; a repeating-key cipher flattens it toward 0.038. Decipher uses it both to fingerprint the scheme and to recover a Vigenère key length.",
  },
  {
    name: "χ² frequency fit",
    body: "Scores a candidate plaintext against the expected English letter distribution. Every Caesar, Affine and Rail Fence key is ranked by how little it deviates.",
  },
  {
    name: "Quadgram hill-climbing",
    body: "The heart of the substitution solver. Starting from a random key, it swaps two letters at a time and keeps the swap whenever the four-letter log-probability of the decrypt improves — restarting from fresh keys to escape local maxima.",
  },
  {
    name: "Repeating-key XOR",
    body: "Key length is found by minimising the normalised Hamming distance between blocks; each key byte is then the single byte that makes its column look most like English.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">About</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
        From assignment to workbench
      </h1>

      <div className="mt-8 space-y-5 text-lg leading-relaxed text-fg-dim">
        <p>
          Decipher began as a stack of cryptography assignments — the CS641
          series, where each week meant breaking a harder cipher by hand and in
          Python: substitution, Vigenère, a substitution-permutation network, a
          from-scratch DES, and finally RSA. The original solvers still live in
          the <code className="rounded bg-panel px-1.5 py-0.5 font-mono text-sm text-accent">legacy/</code>{" "}
          directory of the repository.
        </p>
        <p>
          This is that coursework, rebuilt as something you can actually use. The
          Python scripts have been reimplemented in TypeScript and wired into a
          single interactive workbench — the same algorithms, now with live
          frequency analysis, automatic cipher detection, and a solver that
          streams its progress as it climbs toward readable English. Nothing is
          uploaded anywhere: every byte is processed on your own machine, and the
          heavy hill-climb runs off the main thread in a Web Worker so the page
          never freezes.
        </p>
      </div>

      <h2 className="mt-14 text-2xl font-semibold tracking-tight">How the attacks work</h2>
      <div className="mt-6 space-y-4">
        {TECHNIQUES.map((t) => (
          <div key={t.name} className="rounded-xl border border-line bg-panel/40 p-5">
            <h3 className="font-mono text-sm font-semibold text-accent">{t.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-fg-dim">{t.body}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-14 text-2xl font-semibold tracking-tight">Built with</h2>
      <p className="mt-4 leading-relaxed text-fg-dim">
        Next.js 15 and React 19 on the App Router, Tailwind CSS v4, and a
        quantized quadgram corpus served as a cached binary. The block and
        public-key math — DES over its FIPS bit tables, RSA over native{" "}
        <code className="rounded bg-panel px-1.5 py-0.5 font-mono text-sm text-accent">BigInt</code>{" "}
        — is implemented from scratch, no crypto libraries. It deploys as a fully
        static, edge-cached site.
      </p>

      <div className="mt-14 flex flex-wrap items-center gap-3">
        <Link
          href="/workbench"
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 font-medium text-ink transition-transform hover:-translate-y-0.5"
        >
          Open the Workbench →
        </Link>
        <a
          href="https://github.com/shashvat-singham/Decipher"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-panel/60 px-6 py-3 font-medium text-fg-dim transition-colors hover:border-accent/40 hover:text-fg"
        >
          View the source
        </a>
      </div>
    </div>
  );
}
