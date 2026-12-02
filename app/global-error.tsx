"use client"; // Error boundaries must be client components.

import "./globals.css";
import { useEffect } from "react";
import { DEFAULT_SCHEME, SCHEME_STORAGE_KEY, isScheme } from "@/lib/schemes";
import { ErrorMessage } from "./ErrorMessage";

/**
 * Last resort for errors in the root layout. It replaces the whole document, so it brings
 * its own <html>, styles and colour scheme; no header, since that may be what failed.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  // This page usually renders on the client, where an inline <script> (like the layout's
  // SCHEME_INIT_SCRIPT) never runs, so the saved scheme is applied in an effect instead.
  useEffect(() => {
    try {
      const s = localStorage.getItem(SCHEME_STORAGE_KEY);
      if (isScheme(s) && s !== DEFAULT_SCHEME) document.documentElement.dataset.scheme = s;
    } catch {
      // Storage blocked: keep the default scheme.
    }
  }, []);

  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <title>Virhe / Error – Sanavisa</title>
      </head>
      <body className="min-h-full flex flex-col">
        <ErrorMessage error={error} retry={retry} />
      </body>
    </html>
  );
}
