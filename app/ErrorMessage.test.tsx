import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ErrorMessage } from "./ErrorMessage";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

function serverError() {
  return Object.assign(new Error("db password wrong"), { digest: "2847193650" });
}

it("shows a bilingual heading and moves focus to it", () => {
  render(<ErrorMessage error={serverError()} retry={() => {}} />);
  const heading = screen.getByRole("heading", { level: 1 });
  expect(heading).toHaveTextContent("Jokin meni pieleen / Something went wrong");
  expect(heading).toHaveFocus();
});

it("retries when Try again is clicked", async () => {
  const retry = vi.fn();
  render(<ErrorMessage error={serverError()} retry={retry} />);
  await userEvent.click(screen.getByRole("button", { name: /Try again/ }));
  expect(retry).toHaveBeenCalledOnce();
});

it("links home with a plain link", () => {
  render(<ErrorMessage error={serverError()} retry={() => {}} />);
  expect(screen.getByRole("link", { name: /Home/ })).toHaveAttribute("href", "/");
});

it("logs the error but never shows its message or digest", () => {
  const error = serverError();
  const { container } = render(<ErrorMessage error={error} retry={() => {}} />);
  expect(console.error).toHaveBeenCalledWith(error);
  expect(container).not.toHaveTextContent("db password wrong");
  expect(container).not.toHaveTextContent("2847193650");
});
