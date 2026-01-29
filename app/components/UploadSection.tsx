"use client";

import { Camera } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useEffect, useCallback } from "react";
import {
  STORAGE_KEY,
  MAX_FILE_SIZE_MB,
  MAX_FILE_SIZE_BYTES,
  isDroppableImage,
  hasDraggedFiles,
} from "@/lib/upload";

type DragState = "idle" | "viable" | "rejected" | "too-large";

export function UploadSection() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const readerRef = useRef<FileReader | null>(null);
  const [dragState, setDragState] = useState<DragState>("idle");
  const [globalDragging, setGlobalDragging] = useState(false);
  const dragCounterRef = useRef(0);

  const processFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) return;
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setDragState("too-large");
        return;
      }

      // Abort any previous read operation
      if (readerRef.current) {
        readerRef.current.abort();
      }

      const reader = new FileReader();
      readerRef.current = reader;

      reader.onload = () => {
        const dataURL = reader.result as string;
        if (typeof sessionStorage !== "undefined") {
          sessionStorage.setItem(STORAGE_KEY, dataURL);
          router.push("/cooked");
        }
      };
      reader.readAsDataURL(file);
    },
    [router],
  );

  // Global window drag detection
  useEffect(() => {
    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      dragCounterRef.current++;
      if (isDroppableImage(e)) {
        setGlobalDragging(true);
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragCounterRef.current--;
      if (dragCounterRef.current === 0) {
        setGlobalDragging(false);
      }
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      dragCounterRef.current = 0;
      setGlobalDragging(false);

      const file = e.dataTransfer?.files?.[0];
      if (file && isDroppableImage(e)) {
        processFile(file);
      }
    };

    window.addEventListener("dragenter", handleDragEnter);
    window.addEventListener("dragleave", handleDragLeave);
    window.addEventListener("dragover", handleDragOver);
    window.addEventListener("drop", handleDrop);

    return () => {
      window.removeEventListener("dragenter", handleDragEnter);
      window.removeEventListener("dragleave", handleDragLeave);
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("drop", handleDrop);
    };
  }, [processFile]);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
    e.target.value = "";
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (hasDraggedFiles(e)) {
      setDragState(isDroppableImage(e) ? "viable" : "rejected");
    }
  }

  function handleDragEnter(e: React.DragEvent) {
    e.preventDefault();
    if (hasDraggedFiles(e)) {
      setDragState(isDroppableImage(e) ? "viable" : "rejected");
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

  const isDragging =
    globalDragging || (dragState !== "idle" && dragState !== "too-large");
  const isRejected = dragState === "rejected";
  const isTooLarge = dragState === "too-large";

  return (
    <>
      {/* Global drag overlay with corner indicators */}
      {globalDragging && (
        <div className="pointer-events-none fixed inset-0 z-50">
          {/* Corner brackets */}
          <div className="absolute left-4 top-4 h-8 w-8 border-l-2 border-t-2 border-zinc-800 dark:border-zinc-200" />
          <div className="absolute right-4 top-4 h-8 w-8 border-r-2 border-t-2 border-zinc-800 dark:border-zinc-200" />
          <div className="absolute bottom-4 left-4 h-8 w-8 border-b-2 border-l-2 border-zinc-800 dark:border-zinc-200" />
          <div className="absolute bottom-4 right-4 h-8 w-8 border-b-2 border-r-2 border-zinc-800 dark:border-zinc-200" />
        </div>
      )}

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
    </>
  );
}
