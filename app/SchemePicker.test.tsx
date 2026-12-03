import { afterEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SCHEME_INIT_SCRIPT, SCHEME_STORAGE_KEY } from "@/lib/schemes";
import { SchemePicker } from "./SchemePicker";

const root = document.documentElement;
const toggle = () => screen.getByRole("button", { name: /Colour scheme/ });
const swatch = (name: string) => screen.getByRole("button", { name });

afterEach(() => {
  delete root.dataset.scheme;
  localStorage.clear();
});

describe("SchemePicker", () => {
  it("is closed at first and names the current scheme, blue by default", () => {
    render(<SchemePicker />);
    expect(toggle()).toHaveAccessibleName("Väriteema / Colour scheme: Sininen / Blue");
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: "Vihreä / Green" })).toBeNull();
  });

  it("offers the three schemes as swatches without visible names", async () => {
    const user = userEvent.setup();
    render(<SchemePicker />);
    await user.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "true");

    const names = ["Sininen / Blue", "Vihreä / Green", "Violetti / Purple"];
    for (const name of names) {
      // Names are screen-reader text only.
      expect(swatch(name).querySelector(".sr-only")).toHaveTextContent(name);
    }
    expect(swatch("Sininen / Blue")).toHaveAttribute("aria-pressed", "true");
    expect(swatch("Vihreä / Green")).toHaveAttribute("aria-pressed", "false");
  });

  it("applies and saves the chosen scheme", async () => {
    const user = userEvent.setup();
    render(<SchemePicker />);
    await user.click(toggle());
    await user.click(swatch("Vihreä / Green"));
    expect(root.dataset.scheme).toBe("green");
    expect(localStorage.getItem(SCHEME_STORAGE_KEY)).toBe("green");
    expect(toggle()).toHaveAccessibleName(/Green/);
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(toggle()).toHaveFocus();

    await user.click(toggle());
    await user.click(swatch("Sininen / Blue"));
    expect(root.dataset.scheme).toBeUndefined();
    expect(localStorage.getItem(SCHEME_STORAGE_KEY)).toBe("blue");
  });

  it("shows the scheme already applied to the page", () => {
    root.dataset.scheme = "purple";
    render(<SchemePicker />);
    expect(toggle()).toHaveAccessibleName(/Purple/);
  });

  it("closes on Escape and returns focus to the toggle", async () => {
    const user = userEvent.setup();
    render(<SchemePicker />);
    await user.click(toggle());
    await user.keyboard("{Escape}");
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(toggle()).toHaveFocus();
  });

  it("closes on a click outside", async () => {
    const user = userEvent.setup();
    render(
      <>
        <SchemePicker />
        <p>Outside</p>
      </>,
    );
    await user.click(toggle());
    await user.click(screen.getByText("Outside"));
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
  });
});

describe("SCHEME_INIT_SCRIPT", () => {
  const runInit = () => new Function(SCHEME_INIT_SCRIPT)();

  it("applies a saved scheme", () => {
    localStorage.setItem(SCHEME_STORAGE_KEY, "purple");
    runInit();
    expect(root.dataset.scheme).toBe("purple");
  });

  it("ignores unknown or default values", () => {
    localStorage.setItem(SCHEME_STORAGE_KEY, "red\"><script>");
    runInit();
    expect(root.dataset.scheme).toBeUndefined();
    localStorage.setItem(SCHEME_STORAGE_KEY, "blue");
    runInit();
    expect(root.dataset.scheme).toBeUndefined();
  });
});
