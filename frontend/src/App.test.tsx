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
});
