import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Screen from "./TaskDetail";
import { api } from "@/api/client";

vi.mock("@/api/client", () => ({
  api: {
    GET: vi.fn(),
    POST: vi.fn(),
  },
}));

function renderScreen() {
  return render(
    <MemoryRouter initialEntries={["/task-detail"]}>
      <Routes>
        <Route path="/task-detail" element={<Screen />} />
        <Route path="/tasks" element={<div>Tasks dashboard</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Task detail: create a task", () => {
  beforeEach(() => {
    vi.mocked(api.POST).mockReset();
  });

  it("[AC-008] creates a task with a title, notes and a due date and returns to the task list", async () => {
    vi.mocked(api.POST).mockResolvedValue({
      data: {
        id: crypto.randomUUID(),
        title: "Send Q4 VAT return",
        notes: "Chase Mirela for the invoice",
        dueDate: "2026-12-23",
        completed: false,
      },
      error: undefined,
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();

    await user.type(screen.getByLabelText("Title *"), "Send Q4 VAT return");
    await user.type(screen.getByLabelText("Notes"), "Chase Mirela for the invoice");
    await user.type(screen.getByLabelText("Due date"), "2026-12-23");
    await user.click(screen.getByRole("button", { name: "Create task" }));

    await waitFor(() =>
      expect(api.POST).toHaveBeenCalledWith("/tasks", {
        body: {
          title: "Send Q4 VAT return",
          notes: "Chase Mirela for the invoice",
          dueDate: "2026-12-23",
        },
      }),
    );
    await waitFor(() => expect(screen.getByText("Tasks dashboard")).toBeInTheDocument());
  });

  it("[AC-009] shows a title-required message and never saves when the title is blank", async () => {
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByRole("button", { name: "Create task" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("A title is required.");
    expect(api.POST).not.toHaveBeenCalled();
  });

  it("[AC-010] saves a task with no due date and sends it as null", async () => {
    vi.mocked(api.POST).mockResolvedValue({
      data: {
        id: crypto.randomUUID(),
        title: "Replace the smoke alarm battery",
        notes: null,
        dueDate: null,
        completed: false,
      },
      error: undefined,
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();

    await user.type(screen.getByLabelText("Title *"), "Replace the smoke alarm battery");
    await user.click(screen.getByRole("button", { name: "Create task" }));

    await waitFor(() =>
      expect(api.POST).toHaveBeenCalledWith("/tasks", {
        body: {
          title: "Replace the smoke alarm battery",
          notes: null,
          dueDate: null,
        },
      }),
    );
    await waitFor(() => expect(screen.getByText("Tasks dashboard")).toBeInTheDocument());
  });
});
