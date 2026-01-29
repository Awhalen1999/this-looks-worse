"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, ArrowBigLeft } from "lucide-react";
import { frames, anyFrameNeedsForeground } from "@/lib/frames";
import { extractForeground, resizeToFit } from "@/lib/filters";
import { STORAGE_KEY } from "@/lib/upload";

type RenderedFrame = {
  id: string;
  name: string;
  dataUrl: string | null;
  backgroundColor: string;
};

export default function CookedPage() {
  const router = useRouter();
  const [results, setResults] = useState<RenderedFrame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function handleStartOver() {
    sessionStorage.removeItem(STORAGE_KEY);
    router.push("/");
  }

  useEffect(() => {
    if (typeof sessionStorage === "undefined") return;
    const dataUrl = sessionStorage.getItem(STORAGE_KEY);
    if (!dataUrl) {
      // Use setTimeout to avoid synchronous setState in effect
      setTimeout(() => {
        setError("No image in session.");
        setLoading(false);
      }, 0);
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = async () => {
      // Precompute foreground once if any frame needs it
      let foreground: ImageBitmap | undefined;
      if (anyFrameNeedsForeground()) {
        const { width, height } = resizeToFit(
          img.naturalWidth,
          img.naturalHeight,
          800,
        );
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          foreground = await extractForeground(canvas);
        }
      }

      // Render all frames
      const rendered: RenderedFrame[] = await Promise.all(
        frames.map(async (frame) => ({
          id: frame.id,
          name: frame.name,
          dataUrl: await frame.renderContent(
            img,
            frame.needsForeground ? foreground : undefined,
          ),
          backgroundColor: frame.backgroundColor,
        })),
      );
      setResults(rendered);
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
    a.download = `cookedphoto-${name.replace(/\s+/g, "-").toLowerCase()}.png`;
    a.click();
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
        <p className="text-zinc-600 dark:text-zinc-400">{error}</p>
        <button
          onClick={handleStartOver}
          className="rounded-full bg-zinc-900 px-6 py-3 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Start over
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-800 dark:border-zinc-600 dark:border-t-zinc-200" />
        <p className="text-zinc-600 dark:text-zinc-400">Cooking it…</p>
      </div>
    );
  }

  return (
    <>
      {/* Start over */}
      <Link
        href="/"
        className="fixed left-4 top-4 z-50 flex items-center gap-2 rounded border border-zinc-800 bg-white/90 px-3 py-2 font-mono text-xs font-medium text-zinc-800 transition hover:bg-white dark:border-zinc-200 dark:bg-zinc-900/90 dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        <ArrowBigLeft className="h-4 w-4 shrink-0" strokeWidth={2} />
        Start over
      </Link>

      <div className="relative">
        {results.map(({ id, name, dataUrl, backgroundColor }) => (
          <section
            key={id}
            className="relative flex min-h-screen w-full items-center justify-center px-4 py-16"
            style={{ backgroundColor }}
            aria-label={name}
          >
            {/* Frame name — bottom left */}
            <div className="absolute bottom-4 left-4">
              <span className="font-mono text-[11px] text-zinc-600/90 dark:text-zinc-400/90">
                {name}
              </span>
            </div>

            {/* Download button — top right */}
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

            {/* Content — centered, max 75% of viewport */}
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
