"use client"; // Error boundaries must be client components.

import { ErrorMessage } from "./ErrorMessage";

/** Catches render errors in every page; the root layout (header) stays visible. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorMessage error={error} retry={retry} />;
}
