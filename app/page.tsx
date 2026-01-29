import { UploadSection } from "./components/UploadSection";

export default function Home() {
  return (
    <div className="min-h-screen px-4 py-8">
      <main className="mx-auto w-full max-w-xl font-mono">
        {/* Header */}
        <header className="border-b border-zinc-600 pb-4">
          <h1 className="text-2xl font-bold uppercase tracking-wide text-zinc-100">
            cooked.photo
          </h1>
        </header>

        {/* Description box */}
        <section
          className="mt-6 border border-zinc-600 bg-zinc-900/50 p-4"
          aria-label="Description"
        >
          <p className="text-sm leading-relaxed text-zinc-300">
            Upload an image. Get a page with 20+ intentionally bad .... maybe
            good versions. Download em if you want. No accounts, no server, all
            in the browser.
          </p>
        </section>

        {/* Upload board */}
        <section className="mt-6" aria-label="Upload">
          <UploadSection />
        </section>

        {/* Demo video */}
        <section className="mt-6" aria-label="Demo video">
          <video
            className="w-full border border-zinc-600"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
          >
            <source src="/demo.mp4" type="video/mp4" />
          </video>
        </section>
      </main>
    </div>
  );
}
