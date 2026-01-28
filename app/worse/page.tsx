"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { filters, runFilter } from "@/lib/filters";

const STORAGE_KEY = "thislooksworse_source";

type Result = {
  id: string;
  name: string;
  dataUrl: string | null;
  frameColor: string;
};

export default function WorsePage() {
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof sessionStorage === "undefined") return;
    const dataUrl = sessionStorage.getItem(STORAGE_KEY);
    if (!dataUrl) {
      setError("No image in session.");
      setLoading(false);
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const next: Result[] = filters.map((f) => ({
        id: f.id,
        name: f.name,
        dataUrl: runFilter(img, f.id) ?? null,
        frameColor: f.frameColor,
      }));
      setResults(next);
      setLoading(false);
    };
    img.onerror = () => {
      setError("Could not load the image.");
      setLoading(false);
    };
    img.src = dataUrl;
  }, []);

  function handleDownload(dataUrl: string | null, name: string) {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `thislooksworse-${name.replace(/\s+/g, "-").toLowerCase()}.png`;
    a.click();
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
        <p className="text-zinc-600 dark:text-zinc-400">{error}</p>
        <Link
          href="/"
          className="rounded-full bg-zinc-900 px-6 py-3 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Start over
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-800 dark:border-zinc-600 dark:border-t-zinc-200" />
        <p className="text-zinc-600 dark:text-zinc-400">Making it worse…</p>
      </div>
    );
  }

  return (
    <>
      {/* Floating back button — fixed top left, pops on any frame */}
      <Link
        href="/"
        className="fixed left-4 top-4 z-50 border-2 border-zinc-900 bg-white px-4 py-2 font-mono text-sm font-bold uppercase tracking-wide text-zinc-900 shadow-md transition hover:bg-zinc-100 dark:border-zinc-100 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
      >
        ← Go back / Start over
      </Link>

      <div className="relative">
        {results.map(({ id, name, dataUrl, frameColor }) => (
          <section
            key={id}
            className="relative flex min-h-screen w-full items-center justify-center px-4 py-16"
            style={{ backgroundColor: frameColor }}
            aria-label={name}
          >
            {/* Filter name — bottom left of this frame */}
            <div className="absolute bottom-4 left-4">
              <span className="inline-block border-2 border-zinc-900 bg-white px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wide text-zinc-900 shadow-md dark:border-zinc-100 dark:bg-zinc-900 dark:text-zinc-100">
                {name}
              </span>
            </div>

            {/* Download button — top right of this frame */}
            <div className="absolute right-4 top-4">
              <button
                type="button"
                onClick={() => handleDownload(dataUrl, name)}
                disabled={!dataUrl}
                className="flex items-center gap-2 rounded border border-zinc-800 bg-white/90 px-3 py-2 font-mono text-xs font-medium text-zinc-800 transition hover:bg-white disabled:opacity-50 dark:border-zinc-200 dark:bg-zinc-900/90 dark:text-zinc-200 dark:hover:bg-zinc-800"
                title={`Download ${name}`}
              >
                <Download className="h-4 w-4" strokeWidth={2} />
                Download
              </button>
            </div>

            {/* Image — centered, max 75% of frame so bg shows on all sides */}
            <div className="flex max-h-[75vh] max-w-[75vw] items-center justify-center">
              {dataUrl ? (
                <img
                  src={dataUrl}
                  alt={name}
                  className="max-h-[75vh] max-w-[75vw] object-contain"
                />
              ) : (
                <span className="font-mono text-sm text-zinc-500">—</span>
              )}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
