import { UploadSection } from "./components/UploadSection";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-100 px-4 dark:bg-zinc-950">
      <main className="w-full max-w-lg text-center">
        <h1 className="mb-2 text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          thislooksworse
        </h1>
        <p className="mb-10 text-zinc-600 dark:text-zinc-400">
          Upload an image. Get a page of 20+ weird, glitchy, intentionally bad versions. Pick your favorites and download. No accounts, no server—all in your browser.
        </p>
        <UploadSection />
      </main>
    </div>
  );
}
