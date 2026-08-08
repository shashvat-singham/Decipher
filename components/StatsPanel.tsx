"use client";

import { useMemo } from "react";
import { analyzeText, suggestCiphers } from "@/lib/analysis";
import { ENGLISH_FREQ, ALPHABET, ENGLISH_IOC } from "@/lib/english";

export function StatsPanel({
  text,
  onPickCipher,
}: {
  text: string;
  onPickCipher: (id: string) => void;
}) {
  const stats = useMemo(() => analyzeText(text), [text]);
  const suggestions = useMemo(() => (text.trim() ? suggestCiphers(text) : []), [text]);

  const maxFreq = Math.max(0.0001, ...stats.letterCounts.map((c) => c / (stats.letters || 1)));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-2.5">
        <Metric label="Letters" value={stats.letters.toString()} />
        <Metric
          label="Index of coinc."
          value={stats.ioc.toFixed(4)}
          hint={
            stats.letters < 20
              ? "need more text"
              : stats.ioc >= ENGLISH_IOC - 0.01
                ? "≈ English"
                : "flattened"
          }
          tone={stats.ioc >= ENGLISH_IOC - 0.01 ? "emerald" : "accent"}
        />
        <Metric label="Entropy" value={`${stats.entropy.toFixed(2)}`} hint="bits/sym" />
      </div>

      <div className="rounded-xl border border-line bg-panel/40 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Letter frequency</h3>
          <span className="font-mono text-[11px] text-muted">observed vs. English</span>
        </div>
        <div className="flex h-28 items-end gap-[2px]">
          {stats.letterCounts.map((count, i) => {
            const observed = stats.letters ? count / stats.letters : 0;
            const expected = ENGLISH_FREQ[i];
            return (
              <div key={i} className="group relative flex flex-1 flex-col items-center justify-end">
                <div
                  className="w-full rounded-sm bg-accent/80 transition-all"
                  style={{ height: `${(observed / maxFreq) * 100}%` }}
                />
                <div
                  className="absolute bottom-0 w-full border-t border-dashed border-gold/70"
                  style={{ bottom: `${(expected / maxFreq) * 100}%` }}
                  aria-hidden
                />
                <span className="mt-1 font-mono text-[9px] text-muted">{ALPHABET[i]}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-3 flex items-center gap-4 font-mono text-[10px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-accent/80" /> observed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0 w-3 border-t border-dashed border-gold/70" /> English baseline
          </span>
        </p>
      </div>

      <div className="rounded-xl border border-line bg-panel/40 p-4">
        <h3 className="mb-3 text-sm font-semibold">Likely ciphers</h3>
        {suggestions.length === 0 ? (
          <p className="text-sm text-muted">
            Paste ciphertext above and the classifier will rank candidate schemes.
          </p>
        ) : (
          <ul className="space-y-2">
            {suggestions.slice(0, 4).map((s) => (
              <li key={s.label}>
                <button
                  onClick={() => onPickCipher(s.cipher)}
                  className="group w-full rounded-lg border border-line-soft bg-panel/60 p-3 text-left transition-colors hover:border-accent/40"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium">{s.label}</span>
                    <span className="font-mono text-xs text-accent">
                      {Math.round(s.confidence * 100)}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2"
                      style={{ width: `${Math.round(s.confidence * 100)}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted">{s.reason}</p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "accent" | "emerald";
}) {
  const toneClass =
    tone === "emerald" ? "text-emerald" : tone === "accent" ? "text-accent" : "text-fg";
  return (
    <div className="rounded-xl border border-line bg-panel/40 p-3">
      <p className="font-mono text-[10px] uppercase tracking-wide text-muted">{label}</p>
      <p className={`mt-1 font-mono text-lg font-semibold ${toneClass}`}>{value}</p>
      {hint && <p className="font-mono text-[10px] text-muted">{hint}</p>}
    </div>
  );
}
