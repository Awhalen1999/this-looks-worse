"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { filters, runFilter } from "@/lib/filters";

const STORAGE_KEY = "thislooksworse_source";

type Result = { id: string; name: string; dataUrl: string | null };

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
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/80 py-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4">
          <Link
            href="/"
            className="text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            ← Start over
          </Link>
          <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            thislooksworse
          </h1>
          <span className="text-sm text-zinc-500 dark:text-zinc-400">
            {results.length} ways worse
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {results.map(({ id, name, dataUrl }) => (
            <div
              key={id}
              className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="aspect-square bg-zinc-100 dark:bg-zinc-800">
                {dataUrl ? (
                  <img
                    src={dataUrl}
                    alt={name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-zinc-500">
                    —
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2 p-3">
                <p className="truncate text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  {name}
                </p>
                <button
                  type="button"
                  onClick={() => handleDownload(dataUrl, name)}
                  disabled={!dataUrl}
                  className="rounded-lg bg-zinc-900 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  Download
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
