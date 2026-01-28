"use client";

import { Camera } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

const STORAGE_KEY = "thislooksworse_source";
// sessionStorage limit is ~5MB, and base64 adds ~33% overhead
const MAX_FILE_SIZE_MB = 3;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

type DragState = "idle" | "viable" | "rejected" | "too-large";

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
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setDragState("too-large");
      return;
    }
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

  const isDragging = dragState !== "idle" && dragState !== "too-large";
  const isRejected = dragState === "rejected";
  const isTooLarge = dragState === "too-large";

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
        className={`inline-flex w-full flex-col items-center gap-3 border border-dashed px-8 py-12 text-center transition ${
          isRejected || isTooLarge
            ? "border-red-500 bg-red-50/80 dark:border-red-700 dark:bg-red-950/40"
            : isDragging
              ? "border-zinc-600 bg-zinc-200 dark:border-zinc-400 dark:bg-zinc-700"
              : "border-zinc-600 bg-zinc-50 hover:border-zinc-500 hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-900 dark:hover:border-zinc-500 dark:hover:bg-zinc-800"
        }`}
      >
        <span className="flex items-center justify-center" aria-hidden>
          {isRejected || isTooLarge ? (
            <span className="text-4xl">🚫</span>
          ) : (
            <Camera
              className="h-10 w-10 text-zinc-700 dark:text-zinc-300"
              strokeWidth={2}
              aria-hidden
            />
          )}
        </span>
        <span
          className={`text-sm font-medium uppercase tracking-wide ${
            isRejected || isTooLarge
              ? "text-red-700 dark:text-red-300"
              : "text-zinc-800 dark:text-zinc-200"
          }`}
        >
          {isTooLarge
            ? `Image too large — max ${MAX_FILE_SIZE_MB}MB`
            : isRejected
              ? "Not an image — drop a photo or image file"
              : isDragging
                ? "Drop it"
                : "Drop image or click to upload"}
        </span>
        <span
          className={`text-xs ${
            isRejected || isTooLarge
              ? "text-red-600 dark:text-red-400"
              : "text-zinc-500 dark:text-zinc-400"
          }`}
        >
          {isTooLarge
            ? "Try a smaller image or compress it first"
            : isRejected
              ? "PDFs and other files aren't supported"
              : `All processing happens in your browser. Max ${MAX_FILE_SIZE_MB}MB.`}
        </span>
      </span>
    </div>
  );
}
