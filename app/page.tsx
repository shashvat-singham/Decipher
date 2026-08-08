import Link from "next/link";
import { CIPHERS } from "@/lib/registry";

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-5">
      <Hero />
      <Capabilities />
      <CipherGrid />
      <HowItWorks />
      <CallToAction />
    </div>
  );
}

function Hero() {
  return (
    <section className="relative py-20 sm:py-28">
      <div className="fade-up mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-panel/60 px-3.5 py-1.5 font-mono text-xs text-fg-dim">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
          Runs entirely in your browser — nothing leaves the page
        </span>
        <h1 className="mt-7 text-balance text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">
          <span className="text-gradient">Read the messages</span>
          <br />
          you were never meant to.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-fg-dim">
          Decipher is an interactive cryptanalysis workbench. Encrypt, decrypt,
          and <em className="not-italic text-fg">break</em> classical ciphers —
          from Caesar to DES — with frequency analysis, automatic cipher
          detection, and a quadgram-scoring solver that cracks substitution
          ciphers with no key at all.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/workbench"
            className="group relative inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 font-medium text-ink transition-transform hover:-translate-y-0.5"
          >
            Open the Workbench
            <span className="transition-transform group-hover:translate-x-0.5">→</span>
          </Link>
          <Link
            href="/#ciphers"
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-panel/60 px-6 py-3 font-medium text-fg-dim transition-colors hover:border-accent/40 hover:text-fg"
          >
            Explore the ciphers
          </Link>
        </div>
      </div>

      <CipherTicker />
    </section>
  );
}

function CipherTicker() {
  const line = "wkh vshoo lv eurnhq — dqg brx duh iuhh";
  return (
    <div className="fade-up mx-auto mt-16 max-w-3xl overflow-hidden rounded-xl border border-line bg-panel/50 glass" style={{ animationDelay: "120ms" }}>
      <div className="flex items-center gap-1.5 border-b border-line-soft px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-rose/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-gold/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald/70" />
        <span className="ml-3 font-mono text-xs text-muted">decipher — caesar break</span>
      </div>
      <div className="space-y-1.5 p-5 font-mono text-sm">
        <p className="text-muted">$ decipher break --auto</p>
        <p className="text-fg-dim">ciphertext&nbsp;&nbsp;<span className="text-rose/90">{line}</span></p>
        <p className="text-fg-dim">detected&nbsp;&nbsp;&nbsp;&nbsp;Caesar shift · IoC 0.0663 · χ² minimised at k=3</p>
        <p className="text-fg-dim">
          plaintext&nbsp;&nbsp;&nbsp;<span className="text-emerald">the spell is broken — and you are free</span>
        </p>
      </div>
    </div>
  );
}

const CAPS = [
  {
    title: "Automatic detection",
    body: "Index of coincidence, χ² and entropy fingerprint the ciphertext and rank the most likely schemes before you lift a finger.",
  },
  {
    title: "Keyless solvers",
    body: "Brute-force Caesar and Affine, IoC-driven Vigenère key recovery, and a quadgram hill-climb that reads plain substitution ciphers with no key.",
  },
  {
    title: "Real block & public-key crypto",
    body: "A from-scratch DES (ECB/CBC) and educational RSA attacks — modulus factoring and the low-exponent e-th-root — over native BigInt.",
  },
  {
    title: "Private by construction",
    body: "Every byte is processed on your device in a Web Worker. No servers, no logging, no network round-trips for your plaintext.",
  },
];

function Capabilities() {
  return (
    <section className="grid gap-4 py-8 sm:grid-cols-2 lg:grid-cols-4">
      {CAPS.map((c, i) => (
        <div
          key={c.title}
          className="fade-up rounded-xl border border-line bg-panel/40 p-5 transition-colors hover:border-line/80"
          style={{ animationDelay: `${i * 60}ms` }}
        >
          <div className="mb-3 grid h-9 w-9 place-items-center rounded-lg border border-line bg-panel font-mono text-sm text-accent">
            {String(i + 1).padStart(2, "0")}
          </div>
          <h3 className="text-[15px] font-semibold">{c.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">{c.body}</p>
        </div>
      ))}
    </section>
  );
}

function CipherGrid() {
  return (
    <section id="ciphers" className="scroll-mt-20 py-16">
      <div className="mb-10 max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">The arsenal</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Nine ciphers, one workbench
        </h2>
        <p className="mt-3 text-fg-dim">
          Each tool encrypts and decrypts, and most come with a dedicated
          cryptanalytic attack. Pick one, or let auto-detect choose.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CIPHERS.map((c, i) => (
          <Link
            key={c.id}
            href={`/workbench?cipher=${c.id}`}
            className="fade-up group relative overflow-hidden rounded-xl border border-line bg-panel/40 p-5 transition-all hover:-translate-y-0.5 hover:border-accent/40"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <div className="flex items-start justify-between">
              <h3 className="text-[15px] font-semibold">{c.name}</h3>
              {c.canBreak && (
                <span className="rounded-full border border-emerald/30 bg-emerald/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-emerald">
                  solver
                </span>
              )}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">{c.tagline}</p>
            <span className="mt-4 inline-block font-mono text-xs text-fg-dim opacity-0 transition-opacity group-hover:opacity-100">
              open →
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

const STEPS = [
  {
    n: "01",
    title: "Paste your ciphertext",
    body: "Drop in text, hex or Base64. Decipher immediately profiles it and shows the letter-frequency spectrum, index of coincidence and entropy.",
  },
  {
    n: "02",
    title: "Detect or choose",
    body: "Let the classifier rank likely ciphers from the statistics, or jump straight to the tool you already have in mind.",
  },
  {
    n: "03",
    title: "Break it",
    body: "Run the attack. Watch the quadgram solver climb toward readable English in real time, or recover a Vigenère key column by column.",
  },
];

function HowItWorks() {
  return (
    <section className="py-16">
      <div className="mb-10 max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">The method</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          From ciphertext to plaintext in three moves
        </h2>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.n} className="relative rounded-xl border border-line bg-panel/40 p-6">
            <span className="font-mono text-4xl font-semibold text-line">{s.n}</span>
            <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function CallToAction() {
  return (
    <section className="py-16">
      <div className="relative overflow-hidden rounded-2xl border border-line bg-panel/50 p-10 text-center glass sm:p-16">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(circle at 50% 0%, rgba(76,201,240,0.16), transparent 60%)",
          }}
          aria-hidden
        />
        <h2 className="relative text-3xl font-semibold tracking-tight sm:text-4xl">
          Ready to break something?
        </h2>
        <p className="relative mx-auto mt-3 max-w-xl text-fg-dim">
          No sign-up, no upload, no key required for the classics. Open the
          workbench and start decrypting.
        </p>
        <Link
          href="/workbench"
          className="relative mt-8 inline-flex items-center gap-2 rounded-lg bg-accent px-7 py-3.5 font-medium text-ink transition-transform hover:-translate-y-0.5"
        >
          Launch the Workbench →
        </Link>
      </div>
    </section>
  );
}
