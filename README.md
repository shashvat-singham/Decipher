<div align="center">
<!-- hero -->

# Decipher

**An interactive cryptanalysis workbench that runs entirely in your browser.**

[![Live demo](https://img.shields.io/badge/Live%20demo-decipher--nine.vercel.app-2ea44f?style=for-the-badge&logo=vercel&logoColor=white)](https://decipher-nine.vercel.app)

![Next.js](https://img.shields.io/badge/Next.js-000000?logo=nextdotjs&logoColor=white) ![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-06B6D4?logo=tailwindcss&logoColor=white) ![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white) ![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white)

<a href="https://decipher-nine.vercel.app"><img src="docs/demo/demo.gif" alt="Decipher in action" width="880"></a>

<sub>Recorded on the live site · <a href="docs/demo/demo.mp4">full-quality video (MP4)</a></sub>

<!-- /hero -->
</div>

Encrypt, decrypt, and *break* classical ciphers — from Caesar to DES and RSA — with live frequency analysis, automatic cipher detection, and a quadgram-scoring solver that cracks monoalphabetic substitution ciphers with no key at all. Every byte is processed on your own device; nothing is ever uploaded.

> Decipher grew out of the CS641 cryptography assignments — a series of hand-and-Python cipher breaks. The original solvers still live under [`legacy/`](./legacy); this project reimplements them in TypeScript and wires them into a single interactive tool.

## Features

- **Automatic detection** — index of coincidence, χ² and entropy fingerprint the ciphertext and rank the most likely schemes.
- **Keyless solvers** — brute-force Caesar and Affine, IoC-driven Vigenère key recovery, and a quadgram hill-climb that reads plain substitution ciphers with no key.
- **Real block & public-key crypto** — a from-scratch DES (ECB/CBC) over the FIPS bit tables, and educational RSA attacks (modulus factoring and the low-exponent *e*-th root) over native `BigInt`.
- **Private by construction** — the heavy hill-climb runs off the main thread in a Web Worker. No servers, no logging, no network round-trips for your plaintext.

Nine ciphers ship in the workbench: Caesar & Atbash, Affine, Vigenère, Monoalphabetic Substitution, Rail Fence, Playfair, XOR, DES, and RSA.

## Tech stack

- [Next.js 15](https://nextjs.org) (App Router) + [React 19](https://react.dev)
- [Tailwind CSS v4](https://tailwindcss.com)
- TypeScript, Web Workers, native `BigInt`
- A quantized quadgram corpus served as a cached binary (`public/quadgrams.bin`)

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To rebuild the quadgram model from a corpus:

```bash
npm run quadgrams
```

## Production build

```bash
npm run build
npm run start
```

## Deploy on Vercel

The app is a standard Next.js project and deploys to [Vercel](https://vercel.com) with zero configuration:

1. Push this repository to GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new) — the framework is detected automatically.
3. Deploy. No environment variables are required.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/shashvat-singham/Decipher)

Optionally set `NEXT_PUBLIC_SITE_URL` to your production domain so Open Graph / canonical URLs resolve correctly.

## Run with Docker

The image uses Next.js standalone output for a small final layer.

```bash
# Build and run directly
docker build -t decipher .
docker run -p 3000:3000 decipher

# …or with Docker Compose
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000).

## Project layout

```
app/            Next.js routes (landing page, workbench, about)
components/     Shared UI (stats panel)
lib/
  ciphers/      Cipher implementations and attacks
  analysis.ts   Text statistics + heuristic classifier
  quadgrams.ts  Quadgram scorer and binary loader
  run.ts        Uniform encrypt/decrypt/break dispatch
  solver.worker.ts  Substitution hill-climb (Web Worker)
public/         quadgrams.bin
legacy/         The original CS641 Python solvers
scripts/        Quadgram corpus builder
```

## License

MIT — see [LICENSE](./LICENSE).
