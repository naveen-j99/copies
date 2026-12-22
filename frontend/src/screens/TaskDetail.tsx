// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.

import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataForm } from "@/blocks";

const { Button, Card, Separator, Stat, Empty } = UI;

const { Plus, Check, Calendar, Clock, Trash, ArrowLeft, AlertCircle, CheckCircle } = Icons;

const TODAY = new Date("2026-12-22T00:00:00");

const INITIAL_TASK = {
  id: "TSK-2048",
  title: "Send Q4 VAT return to Larssen & Co",
  notes:
    "Figures from the November ledger are in the shared drive. Chase Mirela for the amended invoice 4471 before filing.",
  due_date: "2026-12-23",
  completed: false,
  created_at: "9 Dec 2026",
  updated_at: "21 Dec, 16:40",
};

const INITIAL_HISTORY = [
  { what: "Due date moved from 18 Dec to 23 Dec", when: "21 Dec, 16:40" },
  { what: "Notes updated", when: "15 Dec, 09:12" },
  { what: "Task created", when: "9 Dec, 08:05" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LINE = "rgb(226, 224, 214)";
const CARD_SHADOW = "rgba(16, 41, 45, 0.08) 0px 1px 2px 0px, rgb(226, 224, 214) 0px 0px 0px 1px";
const HERO_SHADOW =
  "rgba(255, 255, 255, 0.08) 0px 1px 0px 0px inset, rgba(16, 41, 45, 0.55) 0px 50px 100px -60px";

function parseDate(value) {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value).trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return isNaN(d.getTime()) ? null : d;
}

function prettyDate(value) {
  const d = parseDate(value);
  if (!d) return null;
  return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
}

function dueMeta(task) {
  const d = parseDate(task.due_date);
  if (!d)
    return {
      tone: "none",
      word: "No due date",
      stat: "Not set",
      hint: "Add one to see it in the list",
    };
  const days = Math.round((d - TODAY) / 86400000);
  const pretty = prettyDate(task.due_date);
  if (task.completed)
    return { tone: "none", word: "Completed", stat: "Done", hint: "Was due " + pretty };
  if (days < 0)
    return {
      tone: "overdue",
      word: "Overdue by " + Math.abs(days) + (Math.abs(days) === 1 ? " day" : " days"),
      stat: "-" + Math.abs(days) + (Math.abs(days) === 1 ? " day" : " days"),
      hint: "Was due " + pretty,
    };
  if (days === 0) return { tone: "soon", word: "Due today", stat: "Today", hint: pretty };
  if (days === 1) return { tone: "soon", word: "Due tomorrow", stat: "1 day", hint: pretty };
  if (days <= 3)
    return { tone: "soon", word: "Due in " + days + " days", stat: days + " days", hint: pretty };
  return { tone: "none", word: "Due " + pretty, stat: days + " days", hint: pretty };
}

export default function Screen() {
  const navigate = useNavigate();
  const [mode, setMode] = React.useState("edit");
  const [task, setTask] = React.useState(INITIAL_TASK);
  const [history, setHistory] = React.useState(INITIAL_HISTORY);
  const [formKey, setFormKey] = React.useState(0);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [deleted, setDeleted] = React.useState(null);
  const [flash, setFlash] = React.useState("");

  const due = dueMeta(task);
  const isNew = mode === "new";

  const log = (what) => setHistory((h) => [{ what, when: "Just now" }, ...h].slice(0, 6));

  const onSave = (values) => {
    const next = {
      ...task,
      title: (values.title || "").trim(),
      notes: values.notes || "",
      due_date: (values.due_date || "").trim(),
      updated_at: "Just now",
    };
    if (isNew) {
      next.id = "TSK-2049";
      next.completed = false;
      next.created_at = "22 Dec 2026";
      setTask(next);
      setHistory([{ what: "Task created", when: "Just now" }]);
      setMode("edit");
      setFlash("Task created. It is open on your list.");
    } else {
      setTask(next);
      log("Title, notes and due date saved");
      setFlash("Changes saved.");
    }
  };

  const toggleComplete = () => {
    const now = !task.completed;
    setTask({ ...task, completed: now, updated_at: "Just now" });
    log(now ? "Marked complete" : "Reopened");
    setFlash(now ? "Marked complete." : "Reopened. It is back on your list.");
  };

  const startNew = () => {
    setMode("new");
    setConfirmDelete(false);
    setFlash("");
    setTask({
      id: "",
      title: "",
      notes: "",
      due_date: "",
      completed: false,
      created_at: "",
      updated_at: "",
    });
    setHistory([]);
    setFormKey((k) => k + 1);
  };

  const chip = (tone) => {
    if (tone === "overdue")
      return {
        backgroundColor: brand.primaryColor,
        color: brand.backgroundColor,
        border: "1px solid " + brand.primaryColor,
      };
    if (tone === "soon")
      return {
        backgroundColor: "transparent",
        color: brand.primaryColor,
        border: "1px solid " + brand.primaryColor,
      };
    return {
      backgroundColor: "transparent",
      color: brand.neutralColor,
      border: "1px solid " + LINE,
    };
  };

  const focusable =
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors duration-200";

  if (deleted) {
    return (
      <div className="px-6 py-12" style={{ fontFamily: brand.fontBody, color: brand.primaryColor }}>
        <div className="mx-auto max-w-[1200px]">
          <Card
            className="mx-auto max-w-[560px] p-6"
            style={{ borderRadius: 3, boxShadow: CARD_SHADOW, backgroundColor: "#fff" }}
          >
            <h1
              className="text-[32px] font-semibold leading-tight"
              style={{ fontFamily: brand.fontHeading }}
            >
              Task deleted
            </h1>
            <p className="mt-3 text-[15px]" style={{ color: brand.neutralColor }}>
              “{deleted}” is gone from your list. Nothing else was touched.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                className={"min-h-[44px] " + focusable}
                style={{
                  backgroundColor: brand.primaryColor,
                  color: brand.backgroundColor,
                  borderRadius: 3,
                  outlineColor: brand.accentColor,
                }}
                onClick={() => navigate("tasks")}
              >
                Back to my tasks
              </Button>
              <Button
                variant="ghost"
                className={"min-h-[44px] " + focusable}
                style={{
                  color: brand.primaryColor,
                  borderRadius: 3,
                  outlineColor: brand.accentColor,
                }}
                onClick={startNew}
              >
                <Plus size={14} aria-hidden="true" /> Write a new task
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-16" style={{ fontFamily: brand.fontBody, color: brand.primaryColor }}>
      <style>{`
        @keyframes copiesRise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .copies-rise { animation: copiesRise 250ms cubic-bezier(0.2, 0.8, 0.2, 1); }
        @media (prefers-reduced-motion: reduce) { .copies-rise { animation: none; } }
      `}</style>

      <div className="mx-auto max-w-[1200px] px-6 pt-6">
        <Button
          variant="ghost"
          className={"min-h-[44px] px-2 text-[13px] " + focusable}
          style={{ color: brand.neutralColor, borderRadius: 3, outlineColor: brand.accentColor }}
          onClick={() => navigate("tasks")}
        >
          <ArrowLeft size={14} aria-hidden="true" /> My tasks
        </Button>

        {/* Hero band */}
        <header
          className="mt-3 px-6 py-6 md:px-10 md:py-8"
          style={{
            backgroundColor: brand.primaryColor,
            borderRadius: 3,
            boxShadow: HERO_SHADOW,
            color: brand.backgroundColor,
          }}
        >
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="min-w-0">
              <p
                className="text-[11px] uppercase tracking-[0.14em]"
                style={{ color: "rgba(245,244,238,0.62)" }}
              >
                {isNew ? "New task" : task.id}
              </p>
              <h1
                className="mt-2 max-w-[34ch] text-[32px] font-semibold leading-[1.15]"
                style={{
                  fontFamily: brand.fontHeading,
                  textDecoration: task.completed ? "line-through" : "none",
                }}
              >
                {isNew ? "Write a new task" : task.title}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px]">
                <span
                  className="inline-flex min-h-[26px] items-center gap-1.5 rounded-full px-3"
                  style={{
                    backgroundColor: task.completed
                      ? "rgba(245,244,238,0.14)"
                      : brand.backgroundColor,
                    color: task.completed ? brand.backgroundColor : brand.primaryColor,
                  }}
                >
                  {task.completed ? (
                    <CheckCircle size={12} aria-hidden="true" />
                  ) : (
                    <Clock size={12} aria-hidden="true" />
                  )}
                  {task.completed ? "Completed" : "Open"}
                </span>
                <span
                  className="inline-flex min-h-[26px] items-center gap-1.5 rounded-full px-3"
                  style={{
                    border: "1px solid rgba(245,244,238,0.3)",
                    color: "rgba(245,244,238,0.88)",
                  }}
                >
                  {due.tone === "overdue" ? (
                    <AlertCircle size={12} aria-hidden="true" />
                  ) : (
                    <Calendar size={12} aria-hidden="true" />
                  )}
                  {isNew ? "No due date yet" : due.word}
                </span>
                {!isNew ? (
                  <span style={{ color: "rgba(245,244,238,0.55)" }}>Edited {task.updated_at}</span>
                ) : null}
              </div>
            </div>
            {!isNew ? (
              <Button
                variant="ghost"
                className={"min-h-[44px] " + focusable}
                style={{
                  color: brand.backgroundColor,
                  border: "1px solid rgba(245,244,238,0.34)",
                  borderRadius: 3,
                  outlineColor: brand.backgroundColor,
                }}
                onClick={startNew}
              >
                <Plus size={14} aria-hidden="true" /> New task
              </Button>
            ) : null}
          </div>
        </header>

        {flash ? (
          <p
            className="copies-rise mt-3 inline-flex items-center gap-2 px-3 py-2 text-[13px]"
            role="status"
            style={{ backgroundColor: "#fff", borderRadius: 3, boxShadow: CARD_SHADOW }}
          >
            <Check size={14} aria-hidden="true" style={{ color: brand.primaryColor }} />
            {flash}
          </p>
        ) : null}

        {/* Grid: form + side rail */}
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2">
            <Card
              className="p-6"
              style={{ borderRadius: 3, boxShadow: CARD_SHADOW, backgroundColor: "#fff" }}
            >
              <h2 className="text-[17px] font-semibold" style={{ fontFamily: brand.fontHeading }}>
                {isNew ? "What needs doing?" : "Task details"}
              </h2>
              <p className="mt-1 text-[13px]" style={{ color: brand.neutralColor }}>
                A title is required. Notes and a due date are optional. Dates use the format
                2026-12-23.
              </p>
              <div className="mt-6">
                <DataForm
                  key={mode + "-" + formKey}
                  fields={[
                    {
                      key: "title",
                      label: "Title",
                      required: true,
                      placeholder: "Send Q4 VAT return",
                    },
                    {
                      key: "notes",
                      label: "Notes",
                      type: "textarea",
                      placeholder: "Context, links, who to chase",
                    },
                    { key: "due_date", label: "Due date", placeholder: "2026-12-23" },
                  ]}
                  defaultValues={{ title: task.title, notes: task.notes, due_date: task.due_date }}
                  submitLabel={isNew ? "Create task" : "Save changes"}
                  successMessage={isNew ? "Task created." : "Changes saved."}
                  onSubmit={onSave}
                />
              </div>
            </Card>

            <section className="mt-6">
              <h2
                className="text-[13px] font-semibold uppercase tracking-[0.12em]"
                style={{ color: brand.neutralColor }}
              >
                Changes
              </h2>
              <div
                className="mt-3"
                style={{ backgroundColor: "#fff", borderRadius: 3, boxShadow: CARD_SHADOW }}
              >
                {history.length === 0 ? (
                  <Empty
                    title="Nothing recorded yet"
                    description="Once you save this task, every edit you make shows up here with its time."
                  />
                ) : (
                  <ol className="px-6 py-2">
                    {history.map((h, i) => (
                      <li
                        key={h.when + i}
                        className="flex items-baseline justify-between gap-6 py-3 text-[15px]"
                        style={{ borderTop: i === 0 ? "none" : "1px solid " + LINE }}
                      >
                        <span>{h.what}</span>
                        <span
                          className="shrink-0 text-[12px]"
                          style={{ color: brand.neutralColor, fontVariantNumeric: "tabular-nums" }}
                        >
                          {h.when}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </section>
          </section>

          {/* Side rail */}
          <aside className="space-y-6">
            <div style={{ fontVariantNumeric: "tabular-nums" }}>
              <Stat
                label={task.completed ? "Finished" : "Time left"}
                value={isNew ? "Not set" : due.stat}
                hint={isNew ? "Give it a due date to track it" : due.hint}
              />
            </div>

            <Card
              className="p-6"
              style={{ borderRadius: 3, boxShadow: CARD_SHADOW, backgroundColor: "#fff" }}
            >
              <h2 className="text-[17px] font-semibold" style={{ fontFamily: brand.fontHeading }}>
                Status
              </h2>
              <p className="mt-1 text-[13px]" style={{ color: brand.neutralColor }}>
                {isNew
                  ? "New tasks start open. You can complete it after you save."
                  : task.completed
                    ? "Completed tasks drop to the bottom of your list."
                    : "Open and counted on your dashboard."}
              </p>
              <Button
                className={"mt-4 w-full justify-center min-h-[44px] " + focusable}
                disabled={isNew}
                style={{
                  backgroundColor: task.completed ? "transparent" : brand.primaryColor,
                  color: task.completed ? brand.primaryColor : brand.backgroundColor,
                  border: "1px solid " + brand.primaryColor,
                  borderRadius: 3,
                  opacity: isNew ? 0.45 : 1,
                  outlineColor: brand.accentColor,
                }}
                onClick={toggleComplete}
              >
                {task.completed ? (
                  <ArrowLeft size={14} aria-hidden="true" />
                ) : (
                  <Check size={14} aria-hidden="true" />
                )}
                {task.completed ? "Reopen task" : "Mark complete"}
              </Button>

              <div className="my-5">
                <Separator />
              </div>

              <dl className="space-y-2 text-[13px]">
                <div className="flex justify-between gap-4">
                  <dt style={{ color: brand.neutralColor }}>Due date</dt>
                  <dd>
                    <span
                      className="inline-flex min-h-[24px] items-center gap-1.5 rounded-full px-2.5 text-[12px]"
                      style={{
                        ...chip(isNew ? "none" : due.tone),
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {due.tone === "overdue" ? <AlertCircle size={12} aria-hidden="true" /> : null}
                      {isNew ? "Not set" : prettyDate(task.due_date) || "No due date"}
                    </span>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt style={{ color: brand.neutralColor }}>Created</dt>
                  <dd style={{ fontVariantNumeric: "tabular-nums" }}>
                    {isNew ? "Not saved yet" : task.created_at}
                  </dd>
                </div>
              </dl>
            </Card>

            {!isNew ? (
              <Card
                className="p-6"
                style={{ borderRadius: 3, boxShadow: CARD_SHADOW, backgroundColor: "#fff" }}
              >
                <h2 className="text-[17px] font-semibold" style={{ fontFamily: brand.fontHeading }}>
                  Delete
                </h2>
                {confirmDelete ? (
                  <div className="copies-rise mt-3" role="alertdialog" aria-label="Confirm delete">
                    <p className="text-[13px]">
                      Delete “{task.title}”? It leaves your list for good and the notes go with it.
                    </p>
                    <div className="mt-4 flex gap-2">
                      <Button
                        className={"min-h-[44px] flex-1 justify-center " + focusable}
                        style={{
                          backgroundColor: brand.primaryColor,
                          color: brand.backgroundColor,
                          borderRadius: 3,
                          outlineColor: brand.accentColor,
                        }}
                        onClick={() => setDeleted(task.title)}
                      >
                        <Trash size={14} aria-hidden="true" /> Delete task
                      </Button>
                      <Button
                        variant="ghost"
                        className={"min-h-[44px] justify-center " + focusable}
                        style={{
                          color: brand.primaryColor,
                          border: "1px solid " + LINE,
                          borderRadius: 3,
                          outlineColor: brand.accentColor,
                        }}
                        onClick={() => setConfirmDelete(false)}
                      >
                        Keep it
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="mt-1 text-[13px]" style={{ color: brand.neutralColor }}>
                      There is no undo. We ask once before it goes.
                    </p>
                    <Button
                      variant="ghost"
                      className={"mt-4 w-full justify-center min-h-[44px] " + focusable}
                      style={{
                        color: brand.primaryColor,
                        border: "1px solid " + LINE,
                        borderRadius: 3,
                        outlineColor: brand.accentColor,
                      }}
                      onClick={() => setConfirmDelete(true)}
                    >
                      <Trash size={14} aria-hidden="true" /> Delete this task
                    </Button>
                  </>
                )}
              </Card>
            ) : null}

            <p
              className="flex items-center gap-2 px-1 text-[12px]"
              style={{ color: brand.neutralColor }}
            >
              <Clock size={12} aria-hidden="true" />
              Saved to copies. Last synced at 09:14.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}
