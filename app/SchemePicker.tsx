"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import {
  DEFAULT_SCHEME,
  SCHEMES,
  SCHEME_LABELS,
  SCHEME_STORAGE_KEY,
  SCHEME_SWATCHES,
  isScheme,
  type Scheme,
} from "@/lib/schemes";
import { headerBtn, menuItemState, menuPanel } from "./styles";

// The scheme lives on <html data-scheme>, set early by SCHEME_INIT_SCRIPT in the layout.
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

function getScheme(): Scheme {
  const s = document.documentElement.dataset.scheme;
  return isScheme(s) ? s : DEFAULT_SCHEME;
}

function setScheme(s: Scheme) {
  const root = document.documentElement;
  if (s === DEFAULT_SCHEME) delete root.dataset.scheme;
  else root.dataset.scheme = s;
  try {
    localStorage.setItem(SCHEME_STORAGE_KEY, s);
  } catch {
    // Storage can be unavailable (e.g. private mode); the choice then lasts until reload.
  }
  listeners.forEach((l) => l());
}

/** Scheme name for screen readers and tooltips only; "fi / en" with the Finnish part tagged. */
function SchemeName({ scheme }: { scheme: Scheme }) {
  const [fi, en] = SCHEME_LABELS[scheme].split(" / ");
  return (
    <span className="sr-only">
      <span lang="fi">{fi}</span> / {en}
    </span>
  );
}

// Same disclosure pattern and classes as AccountMenu, so both header dropdowns look alike.
// Colours are shown as swatches; their names are only for screen readers and tooltips.
export function SchemePicker() {
  const scheme = useSyncExternalStore(subscribe, getScheme, () => DEFAULT_SCHEME);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Close on Escape (focus back to the toggle) or on a click outside.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    }
    function onPointer(e: PointerEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={`${headerBtn} flex items-center gap-1`}
      >
        {/* Swatch of the current accent colour. */}
        <span aria-hidden="true" className="size-4 rounded-full bg-accent-800 dark:bg-accent-300" />
        <span className="sr-only">
          <span lang="fi">Väriteema</span> / Colour scheme:
        </span>{" "}
        <SchemeName scheme={scheme} />
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div id={panelId} className={`${menuPanel} flex flex-col gap-1`}>
          {SCHEMES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={s === scheme}
              title={SCHEME_LABELS[s]}
              onClick={() => {
                setScheme(s);
                setOpen(false);
                toggleRef.current?.focus();
              }}
              className={`${menuItemState} flex size-10 items-center justify-center`}
            >
              <span
                aria-hidden="true"
                className={`size-5 rounded-full ${
                  s === scheme
                    ? "ring-2 ring-slate-900 ring-offset-2 ring-offset-white dark:ring-slate-100 dark:ring-offset-slate-800"
                    : ""
                }`}
                style={{ backgroundColor: SCHEME_SWATCHES[s] }}
              />
              <SchemeName scheme={s} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
