import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import Screen from "./SignIn";

function renderScreen() {
  return render(
    <MemoryRouter>
      <Screen />
    </MemoryRouter>,
  );
}

describe("Sign in", () => {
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
