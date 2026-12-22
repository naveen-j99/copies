import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import App from "./App";
import { api } from "@/api/client";

vi.mock("@/api/client", () => ({
  api: {
    GET: vi.fn(),
    POST: vi.fn(),
  },
}));

describe("App", () => {
  it("opens on Sign in, with no menu around it", () => {
    const { container } = render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    expect(container.firstChild).not.toBeNull();
    // The menu belongs to the screens behind sign-in, so none of its links is here.
    expect(screen.queryByRole("link", { name: "My tasks" })).toBeNull();
  });

  it("[AC-003] redirects to the sign-in page when the dashboard is opened without a session", async () => {
    vi.mocked(api.GET).mockResolvedValue({
      data: undefined,
      error: { detail: "Sign in first." },
    } as never);
    render(
      <MemoryRouter initialEntries={["/tasks"]}>
        <App />
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText("Sign in to your task list")).toBeInTheDocument());
    expect(screen.queryByText("File the Q4 VAT return")).toBeNull();
    expect(screen.queryByRole("link", { name: "My tasks" })).toBeNull();
  });

  it("[AC-007] sends the owner back to sign in the next time they use the app after the session has expired", async () => {
    vi.mocked(api.GET)
      .mockResolvedValueOnce({ data: { email: "owner@example.com" }, error: undefined } as never)
      .mockResolvedValueOnce({
        data: undefined,
        error: { detail: "Session expired." },
      } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/tasks"]}>
        <App />
      </MemoryRouter>,
    );
    // Signed in: the guarded dashboard renders normally the first time it is used.
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "My tasks" })).toBeInTheDocument(),
    );

    // Idle time passes; the next time the owner uses the app (navigating inside the
    // guarded area), the guard re-checks the session and finds it has expired.
    await user.click(screen.getByRole("link", { name: "Task detail" }));
    await waitFor(() => expect(screen.getByText("Sign in to your task list")).toBeInTheDocument());
    expect(screen.queryByRole("link", { name: "My tasks" })).toBeNull();
  });
});
