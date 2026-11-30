import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { authClient } from "@/lib/auth-client";
import { deleteMyData } from "../actions/account";
import { DeleteMyData } from "./DeleteMyData";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("../actions/account", () => ({ deleteMyData: vi.fn() }));
vi.mock("@/lib/auth-client", () => ({ authClient: { signOut: vi.fn() } }));

const mockedDelete = vi.mocked(deleteMyData);
const mockedSignOut = vi.mocked(authClient.signOut);

beforeEach(() => {
  vi.clearAllMocks();
  mockedSignOut.mockResolvedValue(undefined as never);
});

async function openConfirm() {
  const user = userEvent.setup();
  render(<DeleteMyData />);
  await user.click(screen.getByRole("button", { name: "Poista tietoni / Delete my data" }));
  return user;
}

describe("DeleteMyData", () => {
  it("asks for confirmation first and moves focus to the warning", async () => {
    await openConfirm();
    expect(mockedDelete).not.toHaveBeenCalled();
    expect(screen.getByText(/This permanently deletes/).parentElement).toHaveFocus();
  });

  it("cancels back to the button and returns focus to it", async () => {
    const user = await openConfirm();
    await user.click(screen.getByRole("button", { name: "Peruuta / Cancel" }));
    expect(screen.getByRole("button", { name: "Poista tietoni / Delete my data" })).toHaveFocus();
    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it("deletes, signs out and shows the deleted notice", async () => {
    mockedDelete.mockResolvedValue(true);
    const user = await openConfirm();
    await user.click(screen.getByRole("button", { name: "Poista pysyvästi / Delete permanently" }));
    expect(mockedDelete).toHaveBeenCalledOnce();
    expect(mockedSignOut).toHaveBeenCalledOnce();
    expect(replace).toHaveBeenCalledWith("/stats?deleted=1");
  });

  it("just refreshes signed out when the session had already expired", async () => {
    mockedDelete.mockResolvedValue(false);
    const user = await openConfirm();
    await user.click(screen.getByRole("button", { name: "Poista pysyvästi / Delete permanently" }));
    expect(mockedSignOut).toHaveBeenCalledOnce();
    expect(replace).toHaveBeenCalledWith("/stats");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows an error and stays signed in when deleting fails", async () => {
    mockedDelete.mockRejectedValue(new Error("db down"));
    const user = await openConfirm();
    await user.click(screen.getByRole("button", { name: "Poista pysyvästi / Delete permanently" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Deleting failed");
    expect(mockedSignOut).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    // The user can try again.
    expect(screen.getByRole("button", { name: "Poista pysyvästi / Delete permanently" })).toBeEnabled();
  });
});
