import { UploadSection } from "./components/UploadSection";

export default function Home() {
  return (
    <div className="min-h-screen px-4 py-8">
      <main className="mx-auto w-full max-w-xl font-mono">
        {/* Header */}
        <header className="border-b border-zinc-800 pb-4 dark:border-zinc-600">
          <h1 className="text-2xl font-bold uppercase tracking-wide text-zinc-900 dark:text-zinc-100">
            thislooksworse
          </h1>
        </header>

        {/* Description box */}
        <section
          className="mt-6 border border-zinc-800 bg-zinc-50 p-4 dark:border-zinc-600 dark:bg-zinc-900/50"
          aria-label="Description"
        >
          <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-300">
            Upload an image. Get a page of 20+ weird, glitchy, intentionally bad
            .... maybe good versions. Pick your favorites and download. No
            accounts, no server—all in your browser.
          </p>
        </section>

        {/* Upload board */}
        <section className="mt-6" aria-label="Upload">
          <UploadSection />
        </section>

        {/* Video square — placeholder for later */}
        <section
          className="mt-6 flex aspect-video w-full items-center justify-center border border-zinc-800 bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-900/30"
          aria-label="Video"
        >
          <span className="text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-500">
            Video
          </span>
        </section>
      </main>
    </div>
  );
}
