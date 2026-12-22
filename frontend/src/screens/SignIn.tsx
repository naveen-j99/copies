// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.

import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { setSessionToken } from "@/lib/api";

const { Button, Card, CardContent, Input, Label, Badge } = UI;

const { Check, X, Clock, AlertCircle, CheckCircle } = Icons;

const SESSION_LOG = [
  {
    id: "s-204",
    label: "Signed out on this device",
    when: "22 Dec 2026, 14:32",
    detail: "Chrome, MacBook Air",
  },
  {
    id: "s-203",
    label: "Session expired after 30 min idle",
    when: "21 Dec 2026, 09:47",
    detail: "Safari, iPhone",
  },
  { id: "s-202", label: "Signed in", when: "20 Dec 2026, 08:05", detail: "Chrome, MacBook Air" },
];

const GUARANTEES = [
  "Your password is stored hashed. It is never kept or shown in plain text.",
  "A session ends 30 minutes after you stop using the app.",
  "Signing out revokes the session token straight away.",
  "One owner account. There is no public sign-up.",
];

export default function Screen() {
  const navigate = useNavigate();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [errors, setErrors] = React.useState({});
  const [formError, setFormError] = React.useState(null);
  const [status, setStatus] = React.useState("idle");
  const [failed, setFailed] = React.useState(0);
  const [expiredNotice, setExpiredNotice] = React.useState(true);
  const timers = React.useRef([]);

  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fg = brand.primaryColor;
  const muted = brand.neutralColor;
  const line = "rgba(16, 41, 45, 0.12)";
  const surface = "rgba(255, 255, 255, 0.66)";
  const busy = status === "submitting";
  const done = status === "success";

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy || done) return;
    const next = {};
    const value = email.trim();
    if (!value) next.email = "Enter the email your owner account uses.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
      next.email = "This is not a full email address. Check for a missing @ or domain.";
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    if (Object.keys(next).length) {
      setFormError(null);
      return;
    }
    setFormError(null);
    setStatus("submitting");
    const { data, error } = await api.POST("/auth/login", {
      body: { email: value, password },
    });
    if (error || !data) {
      setStatus("idle");
      setFailed((n) => n + 1);
      setFormError("That email and password do not match. Both are case sensitive.");
      return;
    }
    setSessionToken(data.token);
    setStatus("success");
    const t2 = setTimeout(() => navigate("tasks"), 900);
    timers.current.push(t2);
  }

  const fieldClass =
    "cp-ctl w-full rounded-[3px] border-0 px-3 text-[15px] leading-[1.5] min-h-[44px]";
  const fieldStyle = (invalid) => ({
    backgroundColor: "rgba(255, 255, 255, 0.85)",
    color: fg,
    boxShadow: invalid
      ? `${brand.accentColor} 0px 0px 0px 1px`
      : "rgba(16, 41, 45, 0.08) 0px 1px 2px 0px, rgb(226, 224, 214) 0px 0px 0px 1px",
    fontFamily: brand.fontBody,
  });

  return (
    <div
      className="cp-shell min-h-screen w-full"
      style={{ backgroundColor: brand.backgroundColor, color: fg, fontFamily: brand.fontBody }}
    >
      <style>{`
        .cp-shell { --cp-fg: ${fg}; }
        .cp-ctl:focus-visible { outline: 2px solid var(--cp-fg); outline-offset: 2px; }
        .cp-rise { animation: cp-rise 300ms cubic-bezier(0.2, 0.8, 0.2, 1) both; }
        .cp-slide { animation: cp-slide 200ms cubic-bezier(0.2, 0.8, 0.2, 1) both; }
        .cp-spin { animation: cp-spin 900ms linear infinite; }
        .cp-press { transition: transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 200ms cubic-bezier(0.2, 0.8, 0.2, 1); }
        .cp-press:active:not(:disabled) { transform: translateY(1px); }
        @keyframes cp-rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        @keyframes cp-slide { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
        @keyframes cp-spin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) {
          .cp-rise, .cp-slide, .cp-spin, .cp-press { animation: none !important; transition: none !important; }
        }
      `}</style>

      <header className="w-full" style={{ borderBottom: `1px solid ${line}` }}>
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-6 py-6">
          <div className="flex items-center gap-3">
            <span className="text-[17px] font-semibold tracking-tight" style={{ color: fg }}>
              copies
            </span>
            <Badge
              className="rounded-full px-3 py-1 text-[11px] font-medium"
              style={{ backgroundColor: "rgba(16, 41, 45, 0.08)", color: fg }}
            >
              Private workspace
            </Badge>
          </div>
          <p className="text-[12px]" style={{ color: muted }}>
            One owner. No sign-up, no shared accounts.
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1200px] grid-cols-1 gap-12 px-6 py-12 lg:grid-cols-12">
        <section className="lg:col-span-7">
          <h1
            className="text-[32px] font-semibold leading-tight tracking-tight"
            style={{ color: fg }}
          >
            Sign in to your task list
          </h1>
          <p className="mt-3 max-w-[52ch] text-[15px] leading-[1.6]" style={{ color: muted }}>
            Your tasks, notes and due dates are visible only after you sign in. Everything stays on
            this single owner account.
          </p>

          {expiredNotice && !done && (
            <div
              className="cp-slide mt-6 flex items-start gap-3 rounded-[3px] px-3 py-3"
              style={{ backgroundColor: "rgba(16, 41, 45, 0.06)", border: `1px solid ${line}` }}
            >
              <Clock
                className="mt-[2px] h-4 w-4 shrink-0"
                aria-hidden="true"
                style={{ color: fg }}
              />
              <p className="flex-1 text-[13px] leading-[1.5]" style={{ color: fg }}>
                Your last session expired after 30 minutes idle, so you were brought back here.
                Nothing was lost.
              </p>
              <button
                type="button"
                onClick={() => setExpiredNotice(false)}
                aria-label="Dismiss the session expiry notice"
                className="cp-ctl cp-press -m-2 flex h-11 w-11 items-center justify-center rounded-[3px]"
                style={{ color: muted }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <Card
            className="cp-rise mt-6 rounded-[3px] border-0"
            style={{
              backgroundColor: surface,
              boxShadow:
                "rgba(16, 41, 45, 0.08) 0px 1px 2px 0px, rgb(226, 224, 214) 0px 0px 0px 1px",
            }}
          >
            <CardContent className="p-6">
              {done ? (
                <div className="py-6 text-center">
                  <CheckCircle
                    className="mx-auto h-6 w-6"
                    aria-hidden="true"
                    style={{ color: fg }}
                  />
                  <h2 className="mt-3 text-[17px] font-semibold" style={{ color: fg }}>
                    Signed in
                  </h2>
                  <p className="mt-2 text-[13px]" style={{ color: muted }}>
                    Opening your task list.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate>
                  <h2 className="text-[17px] font-semibold" style={{ color: fg }}>
                    Owner sign-in
                  </h2>

                  {formError && (
                    <div
                      role="alert"
                      className="cp-slide mt-3 flex items-start gap-3 rounded-[3px] px-3 py-3"
                      style={{
                        backgroundColor: "rgba(12, 47, 53, 0.08)",
                        border: `1px solid ${brand.accentColor}`,
                      }}
                    >
                      <AlertCircle
                        className="mt-[2px] h-4 w-4 shrink-0"
                        aria-hidden="true"
                        style={{ color: brand.accentColor }}
                      />
                      <div>
                        <p className="text-[13px] font-medium leading-[1.5]" style={{ color: fg }}>
                          {formError}
                        </p>
                        <p
                          className="mt-1 text-[12px]"
                          style={{ color: muted, fontVariantNumeric: "tabular-nums" }}
                        >
                          {failed} failed {failed === 1 ? "attempt" : "attempts"} in this visit.
                          Your email is kept so you only retype the password.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="mt-6">
                    <Label
                      htmlFor="owner-email"
                      className="block text-[13px] font-medium"
                      style={{ color: fg }}
                    >
                      Email
                    </Label>
                    <p id="owner-email-help" className="mt-1 text-[12px]" style={{ color: muted }}>
                      The address the owner account was set up with.
                    </p>
                    <Input
                      id="owner-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      aria-invalid={errors.email ? "true" : undefined}
                      aria-describedby={
                        errors.email ? "owner-email-help owner-email-error" : "owner-email-help"
                      }
                      className={`${fieldClass} mt-2`}
                      style={fieldStyle(Boolean(errors.email))}
                    />
                    {errors.email && (
                      <p
                        id="owner-email-error"
                        className="cp-slide mt-2 text-[12px] font-medium"
                        style={{ color: brand.accentColor }}
                      >
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div className="mt-6">
                    <div className="flex items-center justify-between gap-3">
                      <Label
                        htmlFor="owner-password"
                        className="block text-[13px] font-medium"
                        style={{ color: fg }}
                      >
                        Password
                      </Label>
                    </div>
                    <p
                      id="owner-password-help"
                      className="mt-1 text-[12px]"
                      style={{ color: muted }}
                    >
                      At least 8 characters. Stored hashed on the server.
                    </p>
                    <Input
                      id="owner-password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      aria-invalid={errors.password ? "true" : undefined}
                      aria-describedby={
                        errors.password
                          ? "owner-password-help owner-password-error"
                          : "owner-password-help"
                      }
                      className={`${fieldClass} mt-2`}
                      style={fieldStyle(Boolean(errors.password))}
                    />
                    {errors.password && (
                      <p
                        id="owner-password-error"
                        className="cp-slide mt-2 text-[12px] font-medium"
                        style={{ color: brand.accentColor }}
                      >
                        {errors.password}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    disabled={busy}
                    className="cp-ctl cp-press mt-6 flex min-h-[48px] w-full items-center justify-center gap-3 rounded-[3px] text-[15px] font-semibold"
                    style={{
                      backgroundColor: fg,
                      color: brand.backgroundColor,
                      opacity: busy ? 0.72 : 1,
                      cursor: busy ? "progress" : "pointer",
                      boxShadow: "rgba(255, 255, 255, 0.08) 0px 1px 0px 0px inset",
                    }}
                  >
                    {busy && (
                      <span
                        aria-hidden="true"
                        className="cp-spin h-4 w-4 rounded-full border-2 border-transparent"
                        style={{
                          borderTopColor: brand.backgroundColor,
                          borderRightColor: brand.backgroundColor,
                        }}
                      />
                    )}
                    {busy ? "Checking your details" : "Sign in"}
                  </Button>

                  <p className="mt-3 text-[12px] leading-[1.5]" style={{ color: muted }}>
                    Forgotten the password? It is reset from the server console where the owner
                    account was created, not from this page.
                  </p>
                </form>
              )}
            </CardContent>
          </Card>
        </section>

        <aside className="lg:col-span-5">
          <div
            className="rounded-[3px] p-6"
            style={{
              backgroundColor: fg,
              color: brand.backgroundColor,
              boxShadow:
                "rgba(255, 255, 255, 0.08) 0px 1px 0px 0px inset, rgba(16, 41, 45, 0.55) 0px 50px 100px -40px",
            }}
          >
            <h2 className="text-[17px] font-semibold" style={{ color: brand.backgroundColor }}>
              How this account is kept private
            </h2>
            <ul className="mt-6 space-y-3">
              {GUARANTEES.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Check
                    className="mt-[3px] h-4 w-4 shrink-0"
                    aria-hidden="true"
                    style={{ color: brand.backgroundColor, opacity: 0.8 }}
                  />
                  <span
                    className="text-[13px] leading-[1.6]"
                    style={{ color: brand.backgroundColor, opacity: 0.86 }}
                  >
                    {item}
                  </span>
                </li>
              ))}
            </ul>

            <div className="my-6" style={{ borderTop: "1px solid rgba(245, 244, 238, 0.18)" }} />

            <h3
              className="text-[12px] font-semibold uppercase tracking-[0.08em]"
              style={{ color: brand.backgroundColor, opacity: 0.6 }}
            >
              Session ledger
            </h3>
            <ul className="mt-3" style={{ fontVariantNumeric: "tabular-nums" }}>
              {SESSION_LOG.map((entry, i) => (
                <li
                  key={entry.id}
                  className="flex items-baseline justify-between gap-6 py-3"
                  style={{ borderTop: i === 0 ? "none" : "1px solid rgba(245, 244, 238, 0.14)" }}
                >
                  <div>
                    <p
                      className="text-[13px] leading-[1.5]"
                      style={{ color: brand.backgroundColor }}
                    >
                      {entry.label}
                    </p>
                    <p
                      className="text-[11px]"
                      style={{ color: brand.backgroundColor, opacity: 0.6 }}
                    >
                      {entry.detail}
                    </p>
                  </div>
                  <p
                    className="shrink-0 text-[12px]"
                    style={{ color: brand.backgroundColor, opacity: 0.74 }}
                  >
                    {entry.when}
                  </p>
                </li>
              ))}
            </ul>
            <p
              className="mt-3 text-[11px] leading-[1.5]"
              style={{ color: brand.backgroundColor, opacity: 0.56 }}
            >
              Shown from this browser only. Sign in to see the full history.
            </p>
          </div>
        </aside>
      </main>

      <footer className="w-full" style={{ borderTop: `1px solid ${line}` }}>
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-6 py-6">
          <p className="text-[12px]" style={{ color: muted }}>
            copies: a private task list for one person.
          </p>
          <p className="text-[12px]" style={{ color: muted, fontVariantNumeric: "tabular-nums" }}>
            Session lifetime 30 minutes idle
          </p>
        </div>
      </footer>
    </div>
  );
}
