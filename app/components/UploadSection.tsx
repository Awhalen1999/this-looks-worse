"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

const STORAGE_KEY = "thislooksworse_source";

type DragState = "idle" | "viable" | "rejected";

function isDraggedImageViable(e: React.DragEvent): boolean {
  const items = e.dataTransfer?.items;
  if (!items?.length) return false;
  const files = Array.from(items).filter((i) => i.kind === "file");
  if (!files.length) return false;
  return files.some((f) => f.type.startsWith("image/"));
}

export function UploadSection() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragState, setDragState] = useState<DragState>("idle");

  function processFile(file: File) {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataURL = reader.result as string;
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, dataURL);
        router.push("/worse");
      }
    };
    reader.readAsDataURL(file);
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
    e.target.value = "";
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.types.includes("Files")) {
      setDragState(isDraggedImageViable(e) ? "viable" : "rejected");
    }
  }

  function handleDragEnter(e: React.DragEvent) {
    e.preventDefault();
    if (e.dataTransfer.types.includes("Files")) {
      setDragState(isDraggedImageViable(e) ? "viable" : "rejected");
    } else {
      setDragState("idle");
    }
  }

  function handleDragLeave(e: React.DragEvent) {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setDragState("idle");
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setDragState("idle");
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    processFile(file);
  }

  const isDragging = dragState !== "idle";
  const isRejected = dragState === "rejected";

  return (
    <div
      role="button"
      tabIndex={0}
      className="cursor-pointer outline-none"
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={handleFile}
        aria-hidden
      />
      <span
        className={`inline-flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-12 py-16 text-center transition ${
          isRejected
            ? "border-red-300 bg-red-50/80 dark:border-red-900/60 dark:bg-red-950/40"
            : isDragging
              ? "border-zinc-500 bg-zinc-200 dark:border-zinc-400 dark:bg-zinc-700"
              : "border-zinc-300 bg-zinc-50 hover:border-zinc-400 hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-900 dark:hover:border-zinc-500 dark:hover:bg-zinc-800"
        }`}
      >
        <span className="text-5xl" aria-hidden>
          {isRejected ? "🚫" : "📷"}
        </span>
        <span
          className={`text-lg font-medium ${
            isRejected
              ? "text-red-700 dark:text-red-300"
              : "text-zinc-800 dark:text-zinc-200"
          }`}
        >
          {isRejected
            ? "Not an image — drop a photo or image file"
            : isDragging
              ? "Drop it"
              : "Drop an image or click to upload"}
        </span>
        <span
          className={`text-sm ${
            isRejected
              ? "text-red-600 dark:text-red-400"
              : "text-zinc-500 dark:text-zinc-400"
          }`}
        >
          {isRejected
            ? "PDFs and other files aren’t supported"
            : "We’ll make it worse. All processing happens in your browser."}
        </span>
      </span>
    </div>
  );
}
