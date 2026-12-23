// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.

import React from "react";
import { useParams } from "react-router-dom";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";

const { Button, Card, CardContent, Input, Label, Textarea, Badge } = UI;

const { ArrowLeft, AlertCircle, Plus, CheckCircle, Trash } = Icons;

const LINE = "rgb(226, 224, 214)";
const CARD_SHADOW = "rgba(16, 41, 45, 0.08) 0px 1px 2px 0px, rgb(226, 224, 214) 0px 0px 0px 1px";

// US-004: creating a task. Title is required (AC-009). Notes and the due date are
// optional (AC-008, AC-010): leaving the due date blank saves the task with no due
// date rather than rejecting the save.
//
// US-005: when the screen is reached with a task id, it loads that task with GET
// /tasks/{id} and edits it in place -- saving with PUT /tasks/{id} instead of creating
// a new one. AC-011: changing the title, notes or due date and saving carries the new
// details back to the list. AC-012: clearing the title and saving leaves the task
// untouched and shows a title-required message, the same as when creating a task.
export default function Screen() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const [title, setTitle] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [dueDate, setDueDate] = React.useState("");
  const [titleError, setTitleError] = React.useState(null);
  const [formError, setFormError] = React.useState(null);
  const [status, setStatus] = React.useState("idle"); // idle | submitting
  const [loadState, setLoadState] = React.useState(isEdit ? "loading" : "ready"); // loading | ready | error
  const [completed, setCompleted] = React.useState(false);
  const [statusBusy, setStatusBusy] = React.useState(false);
  const [statusError, setStatusError] = React.useState(null);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState(null);

  const busy = status === "submitting";

  React.useEffect(() => {
    if (!isEdit) return;
    let active = true;
    setLoadState("loading");
    api
      .GET("/tasks/{id}", { params: { path: { id } } })
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data) {
          setLoadState("error");
          return;
        }
        setTitle(data.title);
        setNotes(data.notes || "");
        setDueDate(data.dueDate || "");
        setCompleted(Boolean(data.completed));
        setLoadState("ready");
      })
      .catch(() => {
        if (active) setLoadState("error");
      });
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      // AC-009 / AC-012: without a title the task is not saved -- no call is made at all.
      setTitleError("A title is required.");
      return;
    }
    setTitleError(null);
    setFormError(null);
    setStatus("submitting");
    const trimmedNotes = notes.trim();
    const trimmedDueDate = dueDate.trim();
    const body = {
      title: trimmedTitle,
      notes: trimmedNotes ? trimmedNotes : null,
      dueDate: trimmedDueDate ? trimmedDueDate : null,
    };
    const { data, error } = isEdit
      ? await api.PUT("/tasks/{id}", { params: { path: { id } }, body })
      : await api.POST("/tasks", { body });
    if (error || !data) {
      setStatus("idle");
      setFormError(
        isEdit
          ? "Could not save these changes. Try again."
          : "Could not save this task. Try again.",
      );
      return;
    }
    setStatus("idle");
    navigate("tasks");
  }

  // AC-013/AC-014: mark the task complete or reopen it. The task is shown as
  // completed and visually distinguished from open tasks once this saves, and
  // reopening returns it to the not-completed state.
  async function handleStatusToggle() {
    if (statusBusy) return;
    const nextCompleted = !completed;
    setStatusBusy(true);
    setStatusError(null);
    const { data, error } = await api.PATCH("/tasks/{id}/status", {
      params: { path: { id } },
      body: { completed: nextCompleted },
    });
    setStatusBusy(false);
    if (error || !data) {
      setStatusError(
        nextCompleted
          ? "Could not mark this task complete. Try again."
          : "Could not reopen this task. Try again.",
      );
      return;
    }
    setCompleted(Boolean(data.completed));
  }

  // AC-015: confirming the delete calls DELETE /tasks/{id}, then returns to the task
  // list where the task no longer appears. AC-016: cancelling closes the prompt
  // without calling the API, so the task remains unchanged.
  async function handleDelete() {
    if (deleting) return;
    setDeleting(true);
    setDeleteError(null);
    const { data, error } = await api.DELETE("/tasks/{id}", { params: { path: { id } } });
    setDeleting(false);
    if (error || !data) {
      setDeleteError("Could not delete this task. Try again.");
      return;
    }
    navigate("tasks");
  }

  const focusable =
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors duration-200";
  const fieldStyle = (invalid) => ({
    borderColor: invalid ? brand.accentColor : LINE,
  });

  return (
    <div className="px-6 py-12" style={{ fontFamily: brand.fontBody, color: brand.primaryColor }}>
      <div className="mx-auto max-w-[720px]">
        <Button
          variant="ghost"
          className={"min-h-[44px] px-2 text-[13px] " + focusable}
          style={{ color: brand.neutralColor, borderRadius: 3, outlineColor: brand.accentColor }}
          onClick={() => navigate("tasks")}
        >
          <ArrowLeft size={14} aria-hidden="true" /> My tasks
        </Button>

        <Card
          className="mt-3 p-0"
          style={{ borderRadius: 3, boxShadow: CARD_SHADOW, backgroundColor: "#fff" }}
        >
          <CardContent className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1
                className="text-[28px] font-semibold leading-tight"
                style={{
                  fontFamily: brand.fontHeading,
                  textDecoration: isEdit && completed ? "line-through" : "none",
                  color: isEdit && completed ? brand.neutralColor : brand.primaryColor,
                }}
              >
                {isEdit ? "Edit task" : "Write a new task"}
              </h1>
              {isEdit && loadState === "ready" ? (
                completed ? (
                  <Badge variant="accent">Completed</Badge>
                ) : null
              ) : null}
            </div>
            <p className="mt-2 text-[13px]" style={{ color: brand.neutralColor }}>
              A title is required. Notes and a due date are optional -- leave the due date blank and
              the task is saved with no due date.
            </p>

            {isEdit && loadState === "ready" ? (
              <div
                className="mt-4 flex flex-wrap items-center gap-3 px-3 py-3"
                style={{ border: "1px solid " + LINE, borderRadius: 3 }}
              >
                <span className="text-[13px]" style={{ color: brand.neutralColor }}>
                  {completed ? (
                    <span className="flex items-center gap-2">
                      <CheckCircle size={14} aria-hidden="true" /> This task is completed.
                    </span>
                  ) : (
                    "This task is not completed."
                  )}
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={statusBusy}
                  className={"min-h-[44px] " + focusable}
                  style={{
                    borderRadius: 3,
                    outlineColor: brand.accentColor,
                    opacity: statusBusy ? 0.72 : 1,
                  }}
                  onClick={handleStatusToggle}
                >
                  {statusBusy ? "Saving" : completed ? "Reopen task" : "Mark complete"}
                </Button>
                {statusError ? (
                  <p
                    role="alert"
                    className="w-full text-[12px] font-medium"
                    style={{ color: brand.accentColor }}
                  >
                    {statusError}
                  </p>
                ) : null}
              </div>
            ) : null}

            {isEdit && loadState === "ready" ? (
              <div className="mt-4">
                {!deleteOpen ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className={"min-h-[44px] " + focusable}
                    style={{
                      color: brand.accentColor,
                      borderRadius: 3,
                      outlineColor: brand.accentColor,
                    }}
                    onClick={() => {
                      setDeleteOpen(true);
                      setDeleteError(null);
                    }}
                  >
                    <Trash size={14} aria-hidden="true" /> Delete task
                  </Button>
                ) : (
                  <div
                    className="flex flex-wrap items-center gap-3 px-3 py-3"
                    style={{ border: "1px solid " + brand.accentColor, borderRadius: 3 }}
                  >
                    <p className="text-[13px]">Delete “{title}”? It will not be recoverable.</p>
                    <span className="flex gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        className={"min-h-[44px] " + focusable}
                        style={{ borderRadius: 3, outlineColor: brand.accentColor }}
                        onClick={() => setDeleteOpen(false)}
                      >
                        Keep it
                      </Button>
                      <Button
                        type="button"
                        disabled={deleting}
                        className={"min-h-[44px] " + focusable}
                        style={{
                          backgroundColor: brand.primaryColor,
                          color: brand.backgroundColor,
                          borderRadius: 3,
                          opacity: deleting ? 0.72 : 1,
                          outlineColor: brand.accentColor,
                        }}
                        onClick={handleDelete}
                      >
                        {deleting ? "Deleting" : "Delete task"}
                      </Button>
                    </span>
                    {deleteError ? (
                      <p
                        role="alert"
                        className="w-full text-[12px] font-medium"
                        style={{ color: brand.accentColor }}
                      >
                        {deleteError}
                      </p>
                    ) : null}
                  </div>
                )}
              </div>
            ) : null}

            {isEdit && loadState === "loading" ? (
              <p className="mt-6 text-[13px]" style={{ color: brand.neutralColor }}>
                Loading this task&hellip;
              </p>
            ) : null}

            {isEdit && loadState === "error" ? (
              <div
                role="alert"
                className="mt-4 flex items-start gap-3 px-3 py-3"
                style={{
                  backgroundColor: "rgba(12, 47, 53, 0.08)",
                  border: "1px solid " + brand.accentColor,
                  borderRadius: 3,
                }}
              >
                <AlertCircle
                  size={16}
                  aria-hidden="true"
                  style={{ color: brand.accentColor, marginTop: 2 }}
                />
                <p className="text-[13px]">Could not load this task. Try again.</p>
              </div>
            ) : null}

            {formError ? (
              <div
                role="alert"
                className="mt-4 flex items-start gap-3 px-3 py-3"
                style={{
                  backgroundColor: "rgba(12, 47, 53, 0.08)",
                  border: "1px solid " + brand.accentColor,
                  borderRadius: 3,
                }}
              >
                <AlertCircle
                  size={16}
                  aria-hidden="true"
                  style={{ color: brand.accentColor, marginTop: 2 }}
                />
                <p className="text-[13px]">{formError}</p>
              </div>
            ) : null}

            {(!isEdit || loadState === "ready") && (
              <form onSubmit={handleSubmit} noValidate className="mt-6">
                <div>
                  <Label htmlFor="task-title">Title *</Label>
                  <Input
                    id="task-title"
                    name="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Send Q4 VAT return"
                    aria-invalid={titleError ? "true" : undefined}
                    aria-describedby={titleError ? "task-title-error" : undefined}
                    className={"mt-2 min-h-[44px] " + focusable}
                    style={{ ...fieldStyle(Boolean(titleError)), outlineColor: brand.accentColor }}
                  />
                  {titleError ? (
                    <p
                      id="task-title-error"
                      role="alert"
                      className="mt-2 text-[12px] font-medium"
                      style={{ color: brand.accentColor }}
                    >
                      {titleError}
                    </p>
                  ) : null}
                </div>

                <div className="mt-6">
                  <Label htmlFor="task-notes">Notes</Label>
                  <Textarea
                    id="task-notes"
                    name="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Context, links, who to chase"
                    className={"mt-2 " + focusable}
                    style={{ borderColor: LINE, outlineColor: brand.accentColor }}
                  />
                </div>

                <div className="mt-6">
                  <Label htmlFor="task-due-date">Due date</Label>
                  <p className="mt-1 text-[12px]" style={{ color: brand.neutralColor }}>
                    Optional. Use the format 2026-12-23. Leave it blank for no due date.
                  </p>
                  <Input
                    id="task-due-date"
                    name="dueDate"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    placeholder="2026-12-23"
                    className={"mt-2 min-h-[44px] " + focusable}
                    style={{ borderColor: LINE, outlineColor: brand.accentColor }}
                  />
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Button
                    type="submit"
                    disabled={busy}
                    className={"min-h-[44px] " + focusable}
                    style={{
                      backgroundColor: brand.primaryColor,
                      color: brand.backgroundColor,
                      borderRadius: 3,
                      opacity: busy ? 0.72 : 1,
                      outlineColor: brand.accentColor,
                    }}
                  >
                    {isEdit ? null : <Plus size={14} aria-hidden="true" />}
                    {busy ? "Saving" : isEdit ? "Save changes" : "Create task"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className={"min-h-[44px] " + focusable}
                    style={{
                      color: brand.primaryColor,
                      borderRadius: 3,
                      outlineColor: brand.accentColor,
                    }}
                    onClick={() => navigate("tasks")}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
