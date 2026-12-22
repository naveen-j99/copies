import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import Screen from "./SignIn";
import { api } from "@/api/client";

vi.mock("@/api/client", () => ({
  api: {
    POST: vi.fn(),
    GET: vi.fn(),
  },
}));

function renderScreen() {
  return render(
    <MemoryRouter>
      <Screen />
    </MemoryRouter>,
  );
}

async function fillAndSubmit(
  user: ReturnType<(typeof import("@testing-library/user-event"))["default"]["setup"]>,
  email: string,
  password: string,
) {
  const emailInput = document.getElementById("owner-email") as HTMLInputElement;
  const passwordInput = document.getElementById("owner-password") as HTMLInputElement;
  await user.type(emailInput, email);
  await user.type(passwordInput, password);
  await user.click(screen.getByRole("button", { name: /sign in/i }));
}

describe("Sign in", () => {
  it("[AC-001] signs in and moves to the task dashboard on success", async () => {
    const token = crypto.randomUUID();
    vi.mocked(api.POST).mockResolvedValue({ data: { token }, error: undefined } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/sign-in"]}>
        <Routes>
          <Route path="/sign-in" element={<Screen />} />
          <Route path="/tasks" element={<div>Tasks dashboard</div>} />
        </Routes>
      </MemoryRouter>,
    );
    await fillAndSubmit(user, "owner@example.com", "a-correct-password");
    await waitFor(() => expect(window.localStorage.getItem("session_token")).toBe(token));
    await waitFor(() => expect(screen.getByText("Tasks dashboard")).toBeInTheDocument(), {
      timeout: 2000,
    });
  });

  it("[AC-002] shows one generic error for wrong credentials that does not name a field", async () => {
    vi.mocked(api.POST).mockResolvedValue({ data: undefined, error: {} } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();
    await fillAndSubmit(user, "owner@example.com", "a-wrong-password");
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "That email and password do not match. Both are case sensitive.",
    );
    expect(screen.queryByText(/Enter the email your owner account uses\./)).toBeNull();
    expect(screen.queryByText("Enter your password.")).toBeNull();
  });

  it("[AC-005] never exposes a sign-up or registration path", () => {
    renderScreen();
    expect(screen.queryByRole("link", { name: /sign up/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /register/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /create account/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /sign up/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /register/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /create account/i })).toBeNull();
  });

  it("[AC-005] states that no public sign-up exists because the app is single-user", () => {
    renderScreen();
    expect(screen.getByText("One owner account. There is no public sign-up.")).toBeInTheDocument();
  });

  it("[AC-004] masks the password field and offers no way to reveal it in plain text", () => {
    renderScreen();
    const passwordInput = document.getElementById("owner-password") as HTMLInputElement;
    expect(passwordInput).not.toBeNull();
    expect(passwordInput.type).toBe("password");
    expect(screen.queryByRole("button", { name: /show password/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /hide password/i })).toBeNull();
  });

  it("[AC-004] never persists the password to local storage while typing", async () => {
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();
    const secret = crypto.randomUUID();
    const passwordInput = document.getElementById("owner-password") as HTMLInputElement;
    await user.type(passwordInput, secret);
    expect(passwordInput.value).toBe(secret);
    expect(JSON.stringify(window.localStorage)).not.toContain(secret);
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key) expect(window.localStorage.getItem(key)).not.toContain(secret);
    }
  });
});
