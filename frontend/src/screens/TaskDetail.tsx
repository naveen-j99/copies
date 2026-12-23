// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.

import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";

const { Button, Card, CardContent, Input, Label, Textarea } = UI;

const { ArrowLeft, AlertCircle, Plus } = Icons;

const LINE = "rgb(226, 224, 214)";
const CARD_SHADOW = "rgba(16, 41, 45, 0.08) 0px 1px 2px 0px, rgb(226, 224, 214) 0px 0px 0px 1px";

// US-004: creating a task. Title is required (AC-009). Notes and the due date are
// optional (AC-008, AC-010): leaving the due date blank saves the task with no due
// date rather than rejecting the save.
export default function Screen() {
  const navigate = useNavigate();
  const [title, setTitle] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [dueDate, setDueDate] = React.useState("");
  const [titleError, setTitleError] = React.useState(null);
  const [formError, setFormError] = React.useState(null);
  const [status, setStatus] = React.useState("idle"); // idle | submitting

  const busy = status === "submitting";

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      // AC-009: without a title the task is not saved -- no call is made at all.
      setTitleError("A title is required.");
      return;
    }
    setTitleError(null);
    setFormError(null);
    setStatus("submitting");
    const trimmedNotes = notes.trim();
    const trimmedDueDate = dueDate.trim();
    const { data, error } = await api.POST("/tasks", {
      body: {
        title: trimmedTitle,
        notes: trimmedNotes ? trimmedNotes : null,
        dueDate: trimmedDueDate ? trimmedDueDate : null,
      },
    });
    if (error || !data) {
      setStatus("idle");
      setFormError("Could not save this task. Try again.");
      return;
    }
    setStatus("idle");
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
            <h1
              className="text-[28px] font-semibold leading-tight"
              style={{ fontFamily: brand.fontHeading }}
            >
              Write a new task
            </h1>
            <p className="mt-2 text-[13px]" style={{ color: brand.neutralColor }}>
              A title is required. Notes and a due date are optional -- leave the due date blank and
              the task is saved with no due date.
            </p>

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
                  <Plus size={14} aria-hidden="true" />
                  {busy ? "Saving" : "Create task"}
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
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
