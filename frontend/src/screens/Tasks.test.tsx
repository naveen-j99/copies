import { render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Screen from "./Tasks";
import { api } from "@/api/client";
import { setSessionToken } from "@/lib/api";

vi.mock("@/api/client", () => ({
  api: {
    GET: vi.fn(),
    POST: vi.fn(),
  },
}));

function renderScreen() {
  return render(
    <MemoryRouter initialEntries={["/tasks"]}>
      <Routes>
        <Route path="/tasks" element={<Screen />} />
        <Route path="/sign-in" element={<div>Sign in screen</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("My tasks", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.mocked(api.POST).mockReset();
  });

  it("[AC-006] offers a sign-out control that opens a confirmation before anything happens", async () => {
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    expect(screen.getByRole("dialog", { name: "Sign out of copies?" })).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();
  });

  it("[AC-006] confirming sign-out revokes the session, clears the saved token and returns to Sign in", async () => {
    const token = crypto.randomUUID();
    setSessionToken(token);
    vi.mocked(api.POST).mockResolvedValue({ data: {}, error: undefined } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    const dialog = screen.getByRole("dialog", { name: "Sign out of copies?" });
    await user.click(within(dialog).getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(api.POST).toHaveBeenCalledWith("/auth/logout"));
    expect(window.localStorage.getItem("session_token")).toBeNull();
    await waitFor(() => expect(screen.getByText("Sign in screen")).toBeInTheDocument());
  });

  it("[AC-006] still clears the session and returns to Sign in when the logout call fails", async () => {
    setSessionToken(crypto.randomUUID());
    vi.mocked(api.POST).mockResolvedValue({
      data: undefined,
      error: { detail: "Could not reach the server." },
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    const dialog = screen.getByRole("dialog", { name: "Sign out of copies?" });
    await user.click(within(dialog).getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(window.localStorage.getItem("session_token")).toBeNull());
    await waitFor(() => expect(screen.getByText("Sign in screen")).toBeInTheDocument());
  });

  it("[AC-006] staying signed in closes the dialog and keeps the saved token", async () => {
    const token = crypto.randomUUID();
    setSessionToken(token);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    await user.click(screen.getByRole("button", { name: "Stay signed in" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(window.localStorage.getItem("session_token")).toBe(token);
    expect(api.POST).not.toHaveBeenCalled();
  });
});
