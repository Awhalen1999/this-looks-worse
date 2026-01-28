"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import {
  filters,
  runFilter,
  anyFilterNeedsForeground,
  extractForeground,
  resizeToFit,
} from "@/lib/filters";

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
    img.onload = async () => {
      // Precompute foreground once if any filter needs it
      let foreground: ImageBitmap | undefined;
      if (anyFilterNeedsForeground()) {
        const { width, height } = resizeToFit(img.naturalWidth, img.naturalHeight, 800);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          foreground = await extractForeground(canvas);
        }
      }

      const next: Result[] = await Promise.all(
        filters.map(async (f) => ({
          id: f.id,
          name: f.name,
          dataUrl:
            (await runFilter(img, f.id, 800, f.needsForeground ? foreground : undefined)) ?? null,
          frameColor: f.frameColor,
        }))
      );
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
      {/* Start over — subtle, top left */}
      <Link
        href="/"
        className="fixed left-4 top-4 z-50 font-mono text-xs text-zinc-700 underline underline-offset-2 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100"
      >
        Start over
      </Link>

      <div className="relative">
        {results.map(({ id, name, dataUrl, frameColor }) => (
          <section
            key={id}
            className="relative flex min-h-screen w-full items-center justify-center px-4 py-16"
            style={{ backgroundColor: frameColor }}
            aria-label={name}
          >
            {/* Filter name — small text, bottom left, subtle */}
            <div className="absolute bottom-4 left-4">
              <span className="font-mono text-[11px] text-zinc-600/90 dark:text-zinc-400/90">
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
