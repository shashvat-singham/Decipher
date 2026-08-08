"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { StatsPanel } from "@/components/StatsPanel";
import { CIPHERS, getCipher } from "@/lib/registry";
import { RUNNERS, type BreakOutput } from "@/lib/run";
import { runSubstitutionSolver, type SolverHandle } from "@/lib/solverClient";
import type { SubstitutionBreakResult } from "@/lib/ciphers/substitution";

type Mode = "encrypt" | "decrypt" | "break";

interface Output {
  kind: "text" | "break" | "error";
  text?: string;
  breakOutput?: BreakOutput;
  error?: string;
  elapsedMs?: number;
}

export function Workbench() {
  const params = useSearchParams();
  const router = useRouter();
  const requested = getCipher(params.get("cipher"));
  const [cipherId, setCipherId] = useState(requested?.id ?? "caesar");
  const [mode, setMode] = useState<Mode>("break");
  const [input, setInput] = useState("");
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [output, setOutput] = useState<Output | null>(null);
  const [solving, setSolving] = useState(false);
  const [liveBest, setLiveBest] = useState<SubstitutionBreakResult | null>(null);
  const solverRef = useRef<SolverHandle | null>(null);

  const runner = RUNNERS[cipherId];
  const meta = getCipher(cipherId)!;

  // Follow ?cipher= deep links (e.g. from the landing-page grid).
  useEffect(() => {
    const fromUrl = getCipher(params.get("cipher"));
    if (fromUrl) setCipherId(fromUrl.id);
  }, [params]);

  // Reset params/output when the cipher changes; keep the input text.
  useEffect(() => {
    const defaults: Record<string, string> = {};
    for (const f of runner.fields) if (f.default != null) defaults[f.key] = f.default;
    setFieldValues(defaults);
    setOutput(null);
    setLiveBest(null);
    if (!runner.supports[mode]) {
      setMode(runner.supports.break ? "break" : "decrypt");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cipherId]);

  // Kill any in-flight worker when leaving the page.
  useEffect(() => () => solverRef.current?.cancel(), []);

  const pickCipher = useCallback(
    (id: string) => {
      setCipherId(id);
      router.replace(`/workbench?cipher=${id}`, { scroll: false });
    },
    [router]
  );

  const setField = (key: string, value: string) =>
    setFieldValues((prev) => ({ ...prev, [key]: value }));

  const loadSample = () => {
    if (!runner.sample) return;
    setInput(runner.sample.input);
    if (runner.sample.params)
      setFieldValues((prev) => ({ ...prev, ...runner.sample!.params }));
    setOutput(null);
    setLiveBest(null);
  };

  const stopSolver = () => {
    solverRef.current?.cancel();
    solverRef.current = null;
    setSolving(false);
    if (liveBest) {
      setOutput({
        kind: "break",
        breakOutput: {
          headline: liveBest.plaintext,
          summary: `Stopped early — best key so far "${liveBest.key}" after ${liveBest.restarts} restarts.`,
        },
      });
    }
  };

  const run = () => {
    if (!input.trim()) {
      setOutput({ kind: "error", error: "Paste some text first." });
      return;
    }

    // The substitution attack runs in a Web Worker and streams progress.
    if (mode === "break" && runner.breakUsesWorker) {
      setSolving(true);
      setLiveBest(null);
      setOutput(null);
      const started = performance.now();
      solverRef.current = runSubstitutionSolver(input, {
        onProgress: (best) => setLiveBest(best),
        onDone: (result) => {
          setSolving(false);
          solverRef.current = null;
          setLiveBest(result);
          setOutput({
            kind: "break",
            elapsedMs: performance.now() - started,
            breakOutput: {
              headline: result.plaintext,
              summary: `Recovered key "${result.key}" — ${result.restarts} restarts, ${result.iterations.toLocaleString()} swaps, quadgram score ${result.score.toFixed(0)}.`,
            },
          });
        },
        onError: (message) => {
          setSolving(false);
          solverRef.current = null;
          setOutput({ kind: "error", error: message });
        },
      });
      return;
    }

    const started = performance.now();
    try {
      if (mode === "break") {
        const result = runner.break!(input, fieldValues);
        setOutput({ kind: "break", breakOutput: result, elapsedMs: performance.now() - started });
      } else {
        const fn = mode === "encrypt" ? runner.encrypt! : runner.decrypt!;
        setOutput({
          kind: "text",
          text: fn(input, fieldValues),
          elapsedMs: performance.now() - started,
        });
      }
    } catch (err) {
      setOutput({ kind: "error", error: err instanceof Error ? err.message : String(err) });
    }
  };

  const resultText =
    output?.kind === "text" ? output.text : output?.kind === "break" ? output.breakOutput?.headline : undefined;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Workbench</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{meta.name}</h1>
        <p className="mt-2 max-w-2xl text-fg-dim">{meta.tagline}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <CipherPicker current={cipherId} onPick={pickCipher} />

          <section className="rounded-xl border border-line bg-panel/40 p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <ModeTabs mode={mode} supports={runner.supports} onChange={setMode} />
              <div className="flex items-center gap-2">
                {runner.sample && (
                  <button
                    onClick={loadSample}
                    className="rounded-md border border-line bg-panel px-3 py-1.5 font-mono text-xs text-fg-dim transition-colors hover:border-accent/40 hover:text-fg"
                  >
                    Load sample
                  </button>
                )}
                {input && (
                  <button
                    onClick={() => {
                      setInput("");
                      setOutput(null);
                      setLiveBest(null);
                    }}
                    className="rounded-md border border-line bg-panel px-3 py-1.5 font-mono text-xs text-muted transition-colors hover:text-fg"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === "encrypt"
                  ? "Type the plaintext to encrypt…"
                  : "Paste the ciphertext here…"
              }
              rows={6}
              spellCheck={false}
              className="w-full resize-y rounded-lg border border-line bg-ink/60 p-4 font-mono text-sm leading-relaxed text-fg outline-none transition-colors placeholder:text-muted/70 focus:border-accent/50"
            />

            {fieldsFor(runner, mode).length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {fieldsFor(runner, mode).map((f) => (
                  <label key={f.key} className="block">
                    <span className="mb-1.5 block font-mono text-[11px] uppercase tracking-wide text-muted">
                      {f.label}
                    </span>
                    {f.type === "select" ? (
                      <select
                        value={fieldValues[f.key] ?? f.default ?? ""}
                        onChange={(e) => setField(f.key, e.target.value)}
                        className="w-full rounded-lg border border-line bg-ink/60 px-3 py-2 font-mono text-sm text-fg outline-none focus:border-accent/50"
                      >
                        {f.options?.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={f.type === "number" ? "number" : "text"}
                        value={fieldValues[f.key] ?? ""}
                        onChange={(e) => setField(f.key, e.target.value)}
                        placeholder={f.placeholder}
                        spellCheck={false}
                        className="w-full rounded-lg border border-line bg-ink/60 px-3 py-2 font-mono text-sm text-fg outline-none transition-colors placeholder:text-muted/60 focus:border-accent/50"
                      />
                    )}
                    {f.hint && <span className="mt-1 block text-[11px] text-muted">{f.hint}</span>}
                  </label>
                ))}
              </div>
            )}

            <div className="mt-5 flex items-center gap-3">
              {solving ? (
                <button
                  onClick={stopSolver}
                  className="inline-flex items-center gap-2 rounded-lg border border-rose/40 bg-rose/10 px-6 py-2.5 font-medium text-rose transition-colors hover:bg-rose/20"
                >
                  <span className="h-2 w-2 animate-pulse rounded-full bg-rose" />
                  Stop solver
                </button>
              ) : (
                <button
                  onClick={run}
                  className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-2.5 font-medium text-ink transition-transform hover:-translate-y-0.5"
                >
                  {mode === "break" ? "Break it" : mode === "encrypt" ? "Encrypt" : "Decrypt"} →
                </button>
              )}
              {output?.elapsedMs != null && (
                <span className="font-mono text-xs text-muted">
                  {output.elapsedMs < 1 ? "<1" : output.elapsedMs.toFixed(0)} ms
                </span>
              )}
            </div>
          </section>

          {solving && (
            <section className="rounded-xl border border-accent/30 bg-panel/40 p-5">
              <div className="mb-3 flex items-center gap-2.5">
                <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
                <h2 className="text-sm font-semibold">Hill-climbing…</h2>
                {liveBest && (
                  <span className="font-mono text-xs text-muted">
                    restart {liveBest.restarts}/24 · score {liveBest.score.toFixed(0)}
                  </span>
                )}
              </div>
              <p className="whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-fg-dim">
                {liveBest?.plaintext ?? "Loading the quadgram model…"}
              </p>
            </section>
          )}

          {output?.kind === "error" && (
            <section className="rounded-xl border border-rose/30 bg-rose/5 p-5">
              <h2 className="mb-1 text-sm font-semibold text-rose">Couldn&apos;t run that</h2>
              <p className="font-mono text-sm text-fg-dim">{output.error}</p>
            </section>
          )}

          {output && output.kind !== "error" && (
            <section className="rounded-xl border border-emerald/25 bg-panel/40 p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-emerald">
                  {output.kind === "break" ? "Broken" : "Result"}
                </h2>
                <div className="flex items-center gap-2">
                  <CopyButton text={resultText ?? ""} />
                  {resultText && (
                    <button
                      onClick={() => {
                        setInput(resultText);
                        setOutput(null);
                      }}
                      className="rounded-md border border-line bg-panel px-3 py-1.5 font-mono text-xs text-fg-dim transition-colors hover:border-accent/40 hover:text-fg"
                    >
                      Use as input
                    </button>
                  )}
                </div>
              </div>
              <p className="whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-fg">
                {resultText}
              </p>
              {output.kind === "break" && output.breakOutput?.summary && (
                <p className="mt-3 border-t border-line-soft pt-3 text-sm text-fg-dim">
                  {output.breakOutput.summary}
                </p>
              )}
              {output.kind === "break" && output.breakOutput?.rows && (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left font-mono text-xs">
                    <thead>
                      <tr className="text-muted">
                        <th className="py-1.5 pr-4 font-medium">candidate</th>
                        <th className="py-1.5 pr-4 font-medium">plaintext</th>
                        <th className="py-1.5 font-medium">score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {output.breakOutput.rows.map((row) => (
                        <tr
                          key={row.label}
                          className={`border-t border-line-soft ${row.best ? "text-emerald" : "text-fg-dim"}`}
                        >
                          <td className="whitespace-nowrap py-2 pr-4">{row.label}</td>
                          <td className="max-w-md truncate py-2 pr-4">{row.plaintext}</td>
                          <td className="whitespace-nowrap py-2">{row.score}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>

        <aside>
          <StatsPanel text={input} onPickCipher={pickCipher} />
        </aside>
      </div>
    </div>
  );
}

function fieldsFor(runner: (typeof RUNNERS)[string], mode: Mode) {
  // Keyless attacks hide the key fields; forceLen stays visible for Vigenère.
  if (mode !== "break") return runner.fields;
  if (runner.id === "vigenere") return runner.fields.filter((f) => f.key === "forceLen");
  if (runner.id === "xor") return runner.fields.filter((f) => f.key === "format");
  if (runner.id === "rsa") return runner.fields.filter((f) => f.key !== "d");
  if (runner.breakUsesWorker || runner.id === "caesar" || runner.id === "affine" || runner.id === "railfence")
    return [];
  return runner.fields;
}

function CipherPicker({ current, onPick }: { current: string; onPick: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {CIPHERS.map((c) => (
        <button
          key={c.id}
          onClick={() => onPick(c.id)}
          className={`rounded-lg border px-3.5 py-2 font-mono text-xs transition-colors ${
            c.id === current
              ? "border-accent/60 bg-accent/10 text-accent"
              : "border-line bg-panel/40 text-fg-dim hover:border-line/80 hover:text-fg"
          }`}
        >
          {c.name}
        </button>
      ))}
    </div>
  );
}

function ModeTabs({
  mode,
  supports,
  onChange,
}: {
  mode: Mode;
  supports: { encrypt: boolean; decrypt: boolean; break: boolean };
  onChange: (m: Mode) => void;
}) {
  const tabs: { id: Mode; label: string }[] = [
    { id: "encrypt", label: "Encrypt" },
    { id: "decrypt", label: "Decrypt" },
    { id: "break", label: "Break" },
  ];
  return (
    <div className="inline-flex rounded-lg border border-line bg-ink/50 p-1">
      {tabs.map((t) =>
        supports[t.id] ? (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
              mode === t.id
                ? t.id === "break"
                  ? "bg-accent text-ink"
                  : "bg-panel-2 text-fg"
                : "text-muted hover:text-fg"
            }`}
          >
            {t.label}
          </button>
        ) : null
      )}
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        timer.current = setTimeout(() => setCopied(false), 1500);
      }}
      className="rounded-md border border-line bg-panel px-3 py-1.5 font-mono text-xs text-fg-dim transition-colors hover:border-accent/40 hover:text-fg"
    >
      {copied ? "Copied ✓" : "Copy"}
    </button>
  );
}
