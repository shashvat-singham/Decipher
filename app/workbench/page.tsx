import { Suspense } from "react";
import { Workbench } from "./Workbench";

export const metadata = {
  title: "Workbench",
  description:
    "Encrypt, decrypt and break classical ciphers interactively — with live frequency analysis and automatic cipher detection.",
};

export default function WorkbenchPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-5 py-20 text-muted">Loading…</div>}>
      <Workbench />
    </Suspense>
  );
}
