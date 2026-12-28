// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { clearSessionToken } from "@/lib/api";

const { Button, Input, Label, Checkbox, Badge, Tabs, Stat, Empty } = UI;

const { Plus, Search, X, Clock, Trash, Edit, AlertCircle, CheckCircle } = Icons;

const OWNER_EMAIL = "naveen.junupala@quorq.ai";
const TODAY = new Date(2026, 11, 22); // Tue 22 December 2026

const STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "done", label: "Done" },
];

const RUNGS = [
  { key: "overdue", label: "Overdue" },
  { key: "today", label: "Due today" },
  { key: "soon", label: "Next 3 days" },
  { key: "later", label: "Later" },
  { key: "none", label: "No due date" },
];

const LINE = "color-mix(in srgb, " + brand.neutralColor + " 34%, transparent)";
const SURFACE = "color-mix(in srgb, white 80%, " + brand.backgroundColor + ")";
const TINT_OVERDUE =
  "color-mix(in srgb, " + brand.primaryColor + " 11%, " + brand.backgroundColor + ")";
const TINT_SOON = "color-mix(in srgb, " + brand.accentColor + " 5%, " + brand.backgroundColor + ")";
const MUTED = brand.neutralColor;
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

function dayDiff(iso) {
  if (!iso) return null;
  const p = iso.split("-");
  const d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  return Math.round((d - TODAY) / 86400000);
}
function bucket(t) {
  const d = dayDiff(t.due_date);
  if (d === null) return "none";
  if (d < 0) return "overdue";
  if (d === 0) return "today";
  if (d <= 3) return "soon";
  return "later";
}
function dueLabel(t) {
  const d = dayDiff(t.due_date);
  if (d === null) return "No due date";
  if (d < 0) return "Overdue by " + Math.abs(d) + (Math.abs(d) === 1 ? " day" : " days");
  if (d === 0) return "Due today";
  if (d === 1) return "Due tomorrow";
  if (d <= 3) return "Due in " + d + " days";
  const p = t.due_date.split("-");
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// GET /tasks returns dueDate (camelCase, per TaskRead). The reminder state itself is
// fetched separately from GET /reminders (AC-024/AC-025/AC-026).
function fromApi(row) {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes || "",
    due_date: row.dueDate ?? null,
    completed: row.completed,
  };
}

export default function Screen() {
  const navigate = useNavigate();
  const [tasks, setTasks] = React.useState([]);
  const [reminders, setReminders] = React.useState([]);
  const [status, setStatus] = React.useState("all");
  const [rung, setRung] = React.useState("any");
  const [query, setQuery] = React.useState("");
  const [view, setView] = React.useState("loading"); // loading | ready | error | empty | expired
  const [confirmId, setConfirmId] = React.useState(null);
  const [toast, setToast] = React.useState(null);
  const [signOutOpen, setSignOutOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [syncedAt, setSyncedAt] = React.useState("09:12");
  const dialogRef = React.useRef(null);

  // AC-008/AC-010: the list the owner sees is loaded straight from GET /tasks, so a
  // task just created -- not completed, with the details entered, or with no due date
  // when none was given -- shows up here.
  const load = React.useCallback(() => {
    setView("loading");
    api
      .GET("/tasks")
      .then(({ data, error }) => {
        if (error || !data) {
          setView("error");
          return;
        }
        const mapped = data.map(fromApi);
        setTasks(mapped);
        setView(mapped.length === 0 ? "empty" : "ready");
      })
      .catch(() => setView("error"));
  }, []);

  // AC-024/AC-026: the reminder banner is driven by GET /reminders, which only ever
  // returns an owner's open, non-dismissed tasks whose due date has arrived or passed;
  // an empty response means no reminder is shown at all.
  const loadReminders = React.useCallback(() => {
    api
      .GET("/reminders")
      .then(({ data, error }) => {
        if (error || !data) return;
        setReminders(
          data.map((r) => ({
            id: r.taskId,
            title: r.title,
            due_date: r.dueDate,
            completed: false,
          })),
        );
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    load();
    loadReminders();
  }, [load, loadReminders]);

  // AC-006: sign out revokes the session on the server, then clears the token kept on
  // this device, then sends the owner back to Sign in. The token is cleared and the
  // owner is sent back even if the server call fails, so a dead session never traps
  // someone on a shared device.
  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await api.POST("/auth/logout");
    } finally {
      clearSessionToken();
      setSigningOut(false);
      setSignOutOpen(false);
      navigate("sign-in");
    }
  }

  React.useEffect(() => {
    if (signOutOpen && dialogRef.current) dialogRef.current.focus();
  }, [signOutOpen]);

  const open = tasks.filter((t) => !t.completed);
  const counts = {
    all: tasks.length,
    open: open.length,
    done: tasks.length - open.length,
  };
  const rungCounts = RUNGS.map((r) => ({
    ...r,
    n: open.filter((t) => bucket(t) === r.key).length,
  }));
  const maxRung = Math.max(1, ...rungCounts.map((r) => r.n));

  const visible = tasks.filter((t) => {
    if (status === "open" && t.completed) return false;
    if (status === "done" && !t.completed) return false;
    if (rung !== "any" && (t.completed || bucket(t) !== rung)) return false;
    const q = query.trim().toLowerCase();
    if (q && !(t.title + " " + t.notes).toLowerCase().includes(q)) return false;
    return true;
  });

  // AC-013/AC-014: marking a task complete or reopening it is saved through
  // PATCH /tasks/{id}/status. The row flips back if the call fails.
  function toggle(t) {
    const nextCompleted = !t.completed;
    setTasks((prev) => prev.map((x) => (x.id === t.id ? { ...x, completed: nextCompleted } : x)));
    api
      .PATCH("/tasks/{id}/status", {
        params: { path: { id: t.id } },
        body: { completed: nextCompleted },
      })
      .then(({ data, error }) => {
        if (error || !data) {
          setTasks((prev) =>
            prev.map((x) => (x.id === t.id ? { ...x, completed: t.completed } : x)),
          );
          setToast("Could not save that change. Try again.");
          return;
        }
        // AC-025: marking the task complete stops its in-app reminder from appearing.
        if (nextCompleted) {
          setReminders((prev) => prev.filter((r) => r.id !== t.id));
        }
        setToast(
          nextCompleted ? "Marked “" + t.title + "” complete." : "Reopened “" + t.title + "”.",
        );
      })
      .catch(() => {
        setTasks((prev) => prev.map((x) => (x.id === t.id ? { ...x, completed: t.completed } : x)));
        setToast("Could not save that change. Try again.");
      });
  }
  // AC-025: dismissing a reminder calls POST /reminders/{task_id}/dismiss; once it
  // succeeds the reminder no longer appears, without touching the task itself.
  function dismissReminder(t) {
    api
      .POST("/reminders/{task_id}/dismiss", { params: { path: { task_id: t.id } } })
      .then(({ data, error }) => {
        if (error || !data) {
          setToast("Could not dismiss this reminder. Try again.");
          return;
        }
        setReminders((prev) => prev.filter((r) => r.id !== t.id));
        setToast("Reminder dismissed. The task stays open in your list.");
      })
      .catch(() => setToast("Could not dismiss this reminder. Try again."));
  }
  // AC-015: confirming the delete calls DELETE /tasks/{id}; once it succeeds the task
  // is removed from the list and no longer appears. AC-016: cancelling (handled by the
  // caller clearing confirmId) never calls this, so the task stays unchanged.
  function destroy(t) {
    setConfirmId(null);
    api
      .DELETE("/tasks/{id}", { params: { path: { id: t.id } } })
      .then(({ data, error }) => {
        if (error || !data) {
          setToast("Could not delete this task. Try again.");
          return;
        }
        setTasks((prev) => prev.filter((x) => x.id !== t.id));
        setToast("Deleted “" + t.title + "”.");
      })
      .catch(() => setToast("Could not delete this task. Try again."));
  }

  const filtersOn = status !== "all" || rung !== "any" || query.trim() !== "";

  return (
    <div
      className="min-h-full"
      style={{
        backgroundColor: brand.backgroundColor,
        color: brand.primaryColor,
        fontFamily: brand.fontBody,
        fontSize: "15px",
      }}
    >
      <style>{`
        @keyframes copiesRowIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .copies-in { animation: copiesRowIn 250ms cubic-bezier(0.2,0.8,0.2,1) both; }
        @media (prefers-reduced-motion: reduce) { .copies-in { animation: none; } * { transition-duration: 1ms !important; } }
      `}</style>

      <div className="mx-auto w-full max-w-[1200px] px-[12px] py-[24px] sm:px-[24px]">
        {/* Hero band */}
        <header
          className="flex flex-wrap items-end justify-between gap-[12px] border-b pb-[24px]"
          style={{ borderColor: LINE }}
        >
          <div>
            <h1
              className="font-semibold tracking-tight"
              style={{ fontSize: "32px", lineHeight: 1.1, fontFamily: brand.fontHeading }}
            >
              My tasks
            </h1>
            <p className="mt-[8px]" style={{ fontSize: "13px", color: MUTED }}>
              Tuesday, 22 December 2026. Signed in as {OWNER_EMAIL}.
            </p>
          </div>
          <div className="flex items-center gap-[8px]">
            <Button
              variant="secondary"
              className={"min-h-[44px] rounded-full " + FOCUS}
              style={{ outlineColor: brand.primaryColor }}
              onClick={() => setSignOutOpen(true)}
            >
              Sign out
            </Button>
            <Button
              className={"min-h-[44px] " + FOCUS}
              style={{
                backgroundColor: brand.primaryColor,
                color: brand.backgroundColor,
                borderRadius: "3px",
                outlineColor: brand.accentColor,
              }}
              onClick={() => navigate("task-detail")}
            >
              <Plus size={14} aria-hidden="true" /> New task
            </Button>
          </div>
        </header>

        {toast && (
          <div
            role="status"
            className="copies-in mt-[12px] flex items-center justify-between gap-[12px] border px-[12px] py-[8px]"
            style={{
              borderColor: LINE,
              backgroundColor: SURFACE,
              borderRadius: "3px",
              fontSize: "13px",
            }}
          >
            <span className="flex items-center gap-[8px]">
              <CheckCircle size={14} aria-hidden="true" />
              {toast}
            </span>
            <button
              type="button"
              aria-label="Hide this message"
              title="Hide this message"
              className={"min-h-[44px] min-w-[44px] " + FOCUS}
              style={{ outlineColor: brand.primaryColor }}
              onClick={() => setToast(null)}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        {view === "expired" ? (
          <section
            className="mt-[24px] border p-[24px]"
            style={{ borderColor: LINE, backgroundColor: SURFACE, borderRadius: "3px" }}
          >
            <h2 className="font-semibold" style={{ fontSize: "17px" }}>
              Your session has expired
            </h2>
            <p className="mt-[8px] max-w-[60ch]" style={{ fontSize: "15px", color: MUTED }}>
              copies locked the list after 30 minutes of no activity. Sign in with your owner email
              and password to pick it up again. Nothing was lost.
            </p>
            <div className="mt-[12px] flex gap-[8px]">
              <Button
                className={"min-h-[44px] " + FOCUS}
                style={{
                  backgroundColor: brand.primaryColor,
                  color: brand.backgroundColor,
                  borderRadius: "3px",
                  outlineColor: brand.accentColor,
                }}
                onClick={() => navigate("sign-in")}
              >
                Sign in again
              </Button>
              <Button
                variant="ghost"
                className={"min-h-[44px] " + FOCUS}
                style={{ outlineColor: brand.primaryColor }}
                onClick={() => setView("ready")}
              >
                Back to preview
              </Button>
            </div>
          </section>
        ) : (
          <>
            {/* Due reminders: the focal point */}
            {view === "ready" && reminders.length > 0 && (
              <section
                aria-labelledby="due-now"
                className="copies-in mt-[24px] p-[24px]"
                style={{
                  backgroundColor: brand.primaryColor,
                  color: brand.backgroundColor,
                  borderRadius: "3px",
                  boxShadow: "rgba(255,255,255,0.08) 0px 1px 0px 0px inset",
                }}
              >
                <h2
                  id="due-now"
                  className="font-semibold"
                  style={{ fontSize: "17px", fontFamily: brand.fontHeading }}
                >
                  {reminders.length === 1
                    ? "1 task is due now"
                    : reminders.length + " tasks are due now"}
                </h2>
                <p className="mt-[6px]" style={{ fontSize: "13px", opacity: 0.78 }}>
                  Clear these before anything else, or put the reminder away for now.
                </p>
                <ul className="mt-[12px] space-y-[8px]">
                  {reminders.map((t) => (
                    <li
                      key={t.id}
                      className="copies-in flex flex-wrap items-center justify-between gap-[8px] border px-[12px] py-[10px]"
                      style={{ borderColor: "rgba(255,255,255,0.22)", borderRadius: "3px" }}
                    >
                      <span className="min-w-0">
                        <span className="block truncate" style={{ fontSize: "15px" }}>
                          {t.title}
                        </span>
                        <span
                          className="block"
                          style={{
                            fontSize: "12px",
                            opacity: 0.78,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {dueLabel(t)}
                        </span>
                      </span>
                      <span className="flex shrink-0 gap-[8px]">
                        <button
                          type={"button"}
                          onClick={() => toggle(t)}
                          className={
                            "min-h-[44px] rounded-full px-[12px] transition-colors duration-200 " +
                            FOCUS
                          }
                          style={{
                            backgroundColor: brand.backgroundColor,
                            color: brand.primaryColor,
                            fontSize: "13px",
                            outlineColor: brand.backgroundColor,
                          }}
                        >
                          Mark complete
                        </button>
                        <button
                          type="button"
                          onClick={() => dismissReminder(t)}
                          className={
                            "min-h-[44px] rounded-full border px-[12px] transition-colors duration-200 " +
                            FOCUS
                          }
                          style={{
                            borderColor: "rgba(255,255,255,0.4)",
                            color: brand.backgroundColor,
                            fontSize: "13px",
                            outlineColor: brand.backgroundColor,
                          }}
                        >
                          Dismiss
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {view === "ready" && reminders.length === 0 && (
              <p
                className="mt-[24px] flex items-center gap-[8px]"
                style={{ fontSize: "13px", color: MUTED }}
              >
                <CheckCircle size={14} aria-hidden="true" /> No task is due right now. The next one
                lands on 23 December.
              </p>
            )}

            {/* Counters */}
            <section
              aria-label="Task counts"
              className="mt-[24px] grid gap-[10px] sm:grid-cols-2 lg:grid-cols-4"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              <Stat
                label="Open tasks"
                value={String(counts.open)}
                hint="Everything not yet ticked off"
              />
              <Stat label="Overdue" value={String(rungCounts[0].n)} hint="Past the due date" />
              <Stat
                label="Due in 3 days"
                value={String(rungCounts[1].n + rungCounts[2].n)}
                hint="Today through 25 December"
              />
              <Stat label="Completed" value={String(counts.done)} hint="Kept for your records" />
            </section>

            <div className="mt-[24px] grid gap-[24px] lg:grid-cols-3">
              {/* The list */}
              <section aria-labelledby="your-tasks" className="lg:col-span-2">
                <div className="flex flex-wrap items-end justify-between gap-[12px]">
                  <h2
                    id="your-tasks"
                    className="font-semibold"
                    style={{ fontSize: "17px", fontFamily: brand.fontHeading }}
                  >
                    Your tasks
                  </h2>
                  <span
                    className="flex items-center gap-[8px]"
                    style={{ fontSize: "12px", color: MUTED }}
                  >
                    <Clock size={12} aria-hidden="true" /> Synced at {syncedAt}
                    <button
                      type="button"
                      className={"underline min-h-[44px] " + FOCUS}
                      style={{ outlineColor: brand.primaryColor }}
                      onClick={() => {
                        setSyncedAt("09:41");
                        load();
                        loadReminders();
                        setToast("List refreshed.");
                      }}
                    >
                      Refresh
                    </button>
                  </span>
                </div>

                <div className="mt-[12px] flex flex-wrap items-end gap-[12px]">
                  <div className="min-w-[200px] grow">
                    <Label htmlFor="task-search" style={{ fontSize: "12px", color: MUTED }}>
                      Search your tasks
                    </Label>
                    <Input
                      id="task-search"
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="VAT, insurance, Gran"
                      className={"mt-[6px] w-full " + FOCUS}
                      style={{
                        borderRadius: "3px",
                        borderColor: LINE,
                        backgroundColor: SURFACE,
                        outlineColor: brand.primaryColor,
                      }}
                    />
                  </div>
                  <Tabs
                    tabs={STATUS_TABS.map((t) => ({
                      key: t.key,
                      label: t.label + " " + counts[t.key],
                    }))}
                    active={status}
                    onChange={setStatus}
                    className="shrink-0"
                  />
                </div>

                <div
                  className="mt-[12px] border"
                  style={{ borderColor: LINE, backgroundColor: SURFACE, borderRadius: "3px" }}
                >
                  {view === "loading" && (
                    <ul
                      aria-busy="true"
                      aria-label="Loading your tasks"
                      className="divide-y"
                      style={{ borderColor: LINE }}
                    >
                      {[0, 1, 2, 3].map((i) => (
                        <li
                          key={i}
                          className="flex items-center gap-[12px] p-[12px]"
                          style={{ borderColor: LINE }}
                        >
                          <span
                            className="h-[18px] w-[18px] animate-pulse"
                            style={{ backgroundColor: LINE, borderRadius: "3px" }}
                          />
                          <span
                            className="h-[12px] grow animate-pulse"
                            style={{ backgroundColor: LINE, borderRadius: "3px" }}
                          />
                          <span
                            className="h-[12px] w-[72px] animate-pulse"
                            style={{ backgroundColor: LINE, borderRadius: "3px" }}
                          />
                        </li>
                      ))}
                    </ul>
                  )}

                  {view === "error" && (
                    <div className="p-[24px]">
                      <p
                        className="flex items-center gap-[8px] font-semibold"
                        style={{ fontSize: "15px" }}
                      >
                        <AlertCircle size={16} aria-hidden="true" /> The list did not load
                      </p>
                      <p
                        className="mt-[6px] max-w-[60ch]"
                        style={{ fontSize: "13px", color: MUTED }}
                      >
                        copies lost the connection while fetching your tasks. Your typed search is
                        still here. Try again, and if it keeps failing, sign out and back in.
                      </p>
                      <Button
                        className={"mt-[12px] min-h-[44px] " + FOCUS}
                        style={{
                          backgroundColor: brand.primaryColor,
                          color: brand.backgroundColor,
                          borderRadius: "3px",
                          outlineColor: brand.accentColor,
                        }}
                        onClick={load}
                      >
                        Try again
                      </Button>
                    </div>
                  )}

                  {view === "empty" && (
                    <div className="p-[24px]">
                      <Empty
                        title="Your list is clear"
                        description="Nothing is saved yet. Add a task with a title, notes and a due date, and it shows up here with its own due-date marker."
                        action={
                          <Button
                            className={"min-h-[44px] " + FOCUS}
                            style={{
                              backgroundColor: brand.primaryColor,
                              color: brand.backgroundColor,
                              borderRadius: "3px",
                              outlineColor: brand.accentColor,
                            }}
                            onClick={() => navigate("task-detail")}
                          >
                            <Plus size={14} aria-hidden="true" /> Add your first task
                          </Button>
                        }
                      />
                    </div>
                  )}

                  {view === "ready" && visible.length === 0 && (
                    <div className="p-[24px]">
                      <Empty
                        title={
                          tasks.length === 0 ? "Your list is clear" : "Nothing matches this view"
                        }
                        description={
                          tasks.length === 0
                            ? "Nothing is saved yet. Add a task with a title, notes and a due date to start the list."
                            : "No task matches the filters you have on. Widen the view to see the rest of the list."
                        }
                        action={
                          tasks.length === 0 ? (
                            <Button
                              className={"min-h-[44px] " + FOCUS}
                              style={{
                                backgroundColor: brand.primaryColor,
                                color: brand.backgroundColor,
                                borderRadius: "3px",
                                outlineColor: brand.accentColor,
                              }}
                              onClick={() => navigate("task-detail")}
                            >
                              <Plus size={14} aria-hidden="true" /> Add your first task
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              className={"min-h-[44px] rounded-full " + FOCUS}
                              style={{ outlineColor: brand.primaryColor }}
                              onClick={() => {
                                setStatus("all");
                                setRung("any");
                                setQuery("");
                              }}
                            >
                              Show all tasks
                            </Button>
                          )
                        }
                      />
                    </div>
                  )}

                  {view === "ready" && visible.length > 0 && (
                    <ul className="divide-y" style={{ borderColor: LINE }}>
                      {visible.map((t) => {
                        const b = bucket(t);
                        const flagged =
                          !t.completed && (b === "overdue" || b === "today" || b === "soon");
                        const bg = t.completed
                          ? "transparent"
                          : b === "overdue"
                            ? TINT_OVERDUE
                            : b === "today" || b === "soon"
                              ? TINT_SOON
                              : "transparent";
                        return (
                          <li
                            key={t.id}
                            className="copies-in"
                            style={{
                              backgroundColor: bg,
                              borderColor: LINE,
                              transition: "background-color 200ms cubic-bezier(0.2,0.8,0.2,1)",
                            }}
                          >
                            <div className="flex items-start gap-[12px] p-[12px]">
                              <label
                                htmlFor={"done-" + t.id}
                                className="flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center"
                              >
                                <span className="sr-only">
                                  {t.completed
                                    ? "Reopen " + t.title
                                    : "Mark " + t.title + " complete"}
                                </span>
                                <Checkbox
                                  id={"done-" + t.id}
                                  checked={t.completed}
                                  onChange={() => toggle(t)}
                                  className={FOCUS}
                                  style={{ outlineColor: brand.primaryColor }}
                                />
                              </label>
                              <span className="min-w-0 grow">
                                <button
                                  type="button"
                                  onClick={() => navigate("task-detail")}
                                  className={"block max-w-full text-left " + FOCUS}
                                  style={{
                                    fontSize: "15px",
                                    outlineColor: brand.primaryColor,
                                    color: t.completed ? MUTED : brand.primaryColor,
                                    textDecoration: t.completed ? "line-through" : "none",
                                  }}
                                >
                                  {t.title}
                                </button>
                                {t.notes && (
                                  <span
                                    className="mt-[6px] block truncate"
                                    style={{ fontSize: "13px", color: MUTED }}
                                  >
                                    {t.notes}
                                  </span>
                                )}
                                <span
                                  className="mt-[6px] flex flex-wrap items-center gap-[8px]"
                                  style={{ fontSize: "12px", fontVariantNumeric: "tabular-nums" }}
                                >
                                  <span
                                    style={{
                                      color: flagged ? brand.primaryColor : MUTED,
                                      fontWeight: flagged ? 600 : 400,
                                    }}
                                  >
                                    {t.completed ? "Completed" : dueLabel(t)}
                                  </span>
                                  {b === "overdue" && !t.completed && (
                                    <Badge variant="danger">Overdue</Badge>
                                  )}
                                  {(b === "today" || b === "soon") && !t.completed && (
                                    <Badge>Due soon</Badge>
                                  )}
                                  {t.completed && <Badge variant="accent">Completed</Badge>}
                                </span>
                              </span>
                              <span className="flex shrink-0 gap-[6px]">
                                <button
                                  type="button"
                                  title="Edit this task"
                                  aria-label={"Edit " + t.title}
                                  onClick={() => navigate("task-detail")}
                                  className={
                                    "flex min-h-[44px] min-w-[44px] items-center justify-center border transition-colors duration-200 " +
                                    FOCUS
                                  }
                                  style={{
                                    borderColor: LINE,
                                    borderRadius: "3px",
                                    outlineColor: brand.primaryColor,
                                  }}
                                >
                                  <Edit size={14} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  title="Delete this task"
                                  aria-label={"Delete " + t.title}
                                  onClick={() => setConfirmId(t.id)}
                                  className={
                                    "flex min-h-[44px] min-w-[44px] items-center justify-center border transition-colors duration-200 " +
                                    FOCUS
                                  }
                                  style={{
                                    borderColor: LINE,
                                    borderRadius: "3px",
                                    outlineColor: brand.primaryColor,
                                  }}
                                >
                                  <Trash size={14} aria-hidden="true" />
                                </button>
                              </span>
                            </div>
                            {confirmId === t.id && (
                              <div
                                className="copies-in flex flex-wrap items-center justify-between gap-[8px] border-t px-[12px] py-[10px]"
                                style={{ borderColor: LINE }}
                                onKeyDown={(e) => {
                                  if (e.key === "Escape") setConfirmId(null);
                                }}
                              >
                                <p style={{ fontSize: "13px" }}>
                                  Delete “{t.title}”? It will not be recoverable.
                                </p>
                                <span className="flex gap-[8px]">
                                  <Button
                                    variant="ghost"
                                    className={"min-h-[44px] rounded-full " + FOCUS}
                                    style={{ outlineColor: brand.primaryColor }}
                                    onClick={() => setConfirmId(null)}
                                  >
                                    Keep it
                                  </Button>
                                  <Button
                                    className={"min-h-[44px] rounded-full " + FOCUS}
                                    style={{
                                      backgroundColor: brand.primaryColor,
                                      color: brand.backgroundColor,
                                      outlineColor: brand.accentColor,
                                    }}
                                    onClick={() => destroy(t)}
                                  >
                                    Delete task
                                  </Button>
                                </span>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>

              {/* Signature: the due ladder */}
              <section aria-labelledby="ladder" className="lg:col-span-1">
                <h2
                  id="ladder"
                  className="font-semibold"
                  style={{ fontSize: "17px", fontFamily: brand.fontHeading }}
                >
                  Open work by due date
                </h2>
                <p className="mt-[6px]" style={{ fontSize: "12px", color: MUTED }}>
                  Pick a rung to narrow the list.
                </p>
                <ul
                  className="mt-[12px] border"
                  style={{ borderColor: LINE, backgroundColor: SURFACE, borderRadius: "3px" }}
                >
                  {rungCounts.map((r) => {
                    const on = rung === r.key;
                    return (
                      <li
                        key={r.key}
                        className="border-b last:border-b-0"
                        style={{ borderColor: LINE }}
                      >
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => {
                            setRung(on ? "any" : r.key);
                            if (!on) setStatus("open");
                          }}
                          className={
                            "flex min-h-[44px] w-full items-center gap-[12px] px-[12px] py-[10px] text-left transition-colors duration-200 " +
                            FOCUS
                          }
                          style={{
                            outlineColor: brand.primaryColor,
                            backgroundColor: on ? TINT_OVERDUE : "transparent",
                          }}
                        >
                          <span
                            className="w-[96px] shrink-0"
                            style={{ fontSize: "13px", fontWeight: on ? 600 : 400 }}
                          >
                            {r.label}
                          </span>
                          <span
                            className="h-[8px] grow"
                            style={{ backgroundColor: LINE, borderRadius: "50px" }}
                          >
                            <span
                              className="block h-[8px]"
                              style={{
                                width: Math.round((r.n / maxRung) * 100) + "%",
                                backgroundColor: r.n ? brand.primaryColor : "transparent",
                                borderRadius: "50px",
                                transition: "width 300ms cubic-bezier(0.2,0.8,0.2,1)",
                              }}
                            />
                          </span>
                          <span
                            className="w-[20px] shrink-0 text-right"
                            style={{ fontSize: "13px", fontVariantNumeric: "tabular-nums" }}
                          >
                            {r.n}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {filtersOn && (
                  <Button
                    variant="secondary"
                    className={"mt-[12px] min-h-[44px] rounded-full " + FOCUS}
                    style={{ outlineColor: brand.primaryColor }}
                    onClick={() => {
                      setStatus("all");
                      setRung("any");
                      setQuery("");
                    }}
                  >
                    Clear filters
                  </Button>
                )}
                <div
                  className="mt-[24px] border p-[12px]"
                  style={{ borderColor: LINE, borderRadius: "3px" }}
                >
                  <h3 className="font-semibold" style={{ fontSize: "13px" }}>
                    Session
                  </h3>
                  <p className="mt-[6px]" style={{ fontSize: "12px", color: MUTED }}>
                    This list is private to {OWNER_EMAIL}. copies signs you out after 30 minutes of
                    no activity.
                  </p>
                </div>
              </section>
            </div>
          </>
        )}

        <div
          className="mt-[24px] flex flex-wrap items-center gap-[8px] border-t pt-[12px]"
          style={{ borderColor: LINE, fontSize: "11px", color: MUTED }}
        >
          <span>Preview a state:</span>
          {["ready", "loading", "empty", "error", "expired"].map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={view === s}
              onClick={() => setView(s)}
              className={"min-h-[32px] rounded-full border px-[10px] " + FOCUS}
              style={{
                borderColor: LINE,
                outlineColor: brand.primaryColor,
                backgroundColor: view === s ? brand.primaryColor : "transparent",
                color: view === s ? brand.backgroundColor : MUTED,
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {signOutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-[24px]"
          style={{
            backgroundColor: "color-mix(in srgb, " + brand.primaryColor + " 55%, transparent)",
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="signout-title"
            tabIndex={-1}
            onKeyDown={(e) => {
              if (e.key === "Escape") setSignOutOpen(false);
            }}
            className="w-full max-w-[420px] p-[24px]"
            style={{
              backgroundColor: brand.backgroundColor,
              borderRadius: "3px",
              boxShadow: "rgba(16,41,45,0.55) 0px 50px 100px",
            }}
          >
            <h2
              id="signout-title"
              className="font-semibold"
              style={{ fontSize: "17px", fontFamily: brand.fontHeading }}
            >
              Sign out of copies?
            </h2>
            <p className="mt-[8px]" style={{ fontSize: "13px", color: MUTED }}>
              The session ends straight away and your tasks stay hidden until you sign in again with
              your email and password.
            </p>
            <div className="mt-[24px] flex justify-end gap-[8px]">
              <Button
                variant="ghost"
                className={"min-h-[44px] rounded-full " + FOCUS}
                style={{ outlineColor: brand.primaryColor }}
                onClick={() => setSignOutOpen(false)}
              >
                Stay signed in
              </Button>
              <Button
                disabled={signingOut}
                className={"min-h-[44px] rounded-full " + FOCUS}
                style={{
                  backgroundColor: brand.primaryColor,
                  color: brand.backgroundColor,
                  outlineColor: brand.accentColor,
                  opacity: signingOut ? 0.72 : 1,
                }}
                onClick={handleSignOut}
              >
                {signingOut ? "Signing out" : "Sign out"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
