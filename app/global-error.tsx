"use client"; // Error boundaries must be client components.

import "./globals.css";
import { SCHEME_INIT_SCRIPT } from "@/lib/schemes";
import { ErrorMessage } from "./ErrorMessage";

/**
 * Last resort for errors in the root layout. It replaces the whole document, so it brings
 * its own <html>, styles and colour scheme; no header, since that may be what failed.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCHEME_INIT_SCRIPT }} />
        <title>Virhe / Error – Sanavisa</title>
      </head>
      <body className="min-h-full flex flex-col">
        <ErrorMessage error={error} retry={retry} />
      </body>
    </html>
  );
}
