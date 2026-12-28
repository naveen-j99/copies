import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Screen from "./TaskDetail";
import { api } from "@/api/client";

vi.mock("@/api/client", () => ({
  api: {
    GET: vi.fn(),
    POST: vi.fn(),
    PUT: vi.fn(),
    PATCH: vi.fn(),
    DELETE: vi.fn(),
  },
}));

function renderScreen() {
  return render(
    <MemoryRouter initialEntries={["/task-detail"]}>
      <Routes>
        <Route path="/task-detail" element={<Screen />} />
        <Route path="/task-detail/:id" element={<Screen />} />
        <Route path="/tasks" element={<div>Tasks dashboard</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderEditScreen(id: string) {
  return render(
    <MemoryRouter initialEntries={["/task-detail/" + id]}>
      <Routes>
        <Route path="/task-detail" element={<Screen />} />
        <Route path="/task-detail/:id" element={<Screen />} />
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

describe("Task detail: edit a task", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.PUT).mockReset();
  });

  it("[AC-011] loads the task, saves the changed title, notes and due date, and returns to the task list", async () => {
    const taskId = crypto.randomUUID();
    vi.mocked(api.GET).mockResolvedValue({
      data: {
        id: taskId,
        title: "Send Q4 VAT return",
        notes: "Chase Mirela for the invoice",
        dueDate: "2026-12-23",
        completed: false,
      },
      error: undefined,
    } as never);
    vi.mocked(api.PUT).mockResolvedValue({
      data: {
        id: taskId,
        title: "Send Q4 VAT return to HMRC",
        notes: "Chase Priya for the invoice",
        dueDate: "2026-12-30",
        completed: false,
      },
      error: undefined,
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderEditScreen(taskId);

    await waitFor(() =>
      expect(api.GET).toHaveBeenCalledWith("/tasks/{id}", { params: { path: { id: taskId } } }),
    );
    expect(await screen.findByDisplayValue("Send Q4 VAT return")).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Title *"));
    await user.type(screen.getByLabelText("Title *"), "Send Q4 VAT return to HMRC");
    await user.clear(screen.getByLabelText("Notes"));
    await user.type(screen.getByLabelText("Notes"), "Chase Priya for the invoice");
    await user.clear(screen.getByLabelText("Due date"));
    await user.type(screen.getByLabelText("Due date"), "2026-12-30");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(api.PUT).toHaveBeenCalledWith("/tasks/{id}", {
        params: { path: { id: taskId } },
        body: {
          title: "Send Q4 VAT return to HMRC",
          notes: "Chase Priya for the invoice",
          dueDate: "2026-12-30",
        },
      }),
    );
    await waitFor(() => expect(screen.getByText("Tasks dashboard")).toBeInTheDocument());
  });

  it("[AC-012] shows a title-required message and never saves when the title is cleared", async () => {
    const taskId = crypto.randomUUID();
    vi.mocked(api.GET).mockResolvedValue({
      data: {
        id: taskId,
        title: "Send Q4 VAT return",
        notes: null,
        dueDate: null,
        completed: false,
      },
      error: undefined,
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderEditScreen(taskId);

    expect(await screen.findByDisplayValue("Send Q4 VAT return")).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Title *"));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("A title is required.");
    expect(api.PUT).not.toHaveBeenCalled();
  });
});

describe("Task detail: mark complete or reopen", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.PATCH).mockReset();
  });

  it("[AC-013] marks an open task complete and visually distinguishes it from open tasks", async () => {
    const taskId = crypto.randomUUID();
    vi.mocked(api.GET).mockResolvedValue({
      data: {
        id: taskId,
        title: "Send Q4 VAT return",
        notes: null,
        dueDate: null,
        completed: false,
      },
      error: undefined,
    } as never);
    vi.mocked(api.PATCH).mockResolvedValue({
      data: {
        id: taskId,
        title: "Send Q4 VAT return",
        notes: null,
        dueDate: null,
        completed: true,
      },
      error: undefined,
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderEditScreen(taskId);

    expect(await screen.findByText("This task is not completed.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mark complete" }));

    await waitFor(() =>
      expect(api.PATCH).toHaveBeenCalledWith("/tasks/{id}/status", {
        params: { path: { id: taskId } },
        body: { completed: true },
      }),
    );
    expect(await screen.findByText("Completed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reopen task" })).toBeInTheDocument();
  });

  it("[AC-014] reopens a completed task and returns it to the not-completed state", async () => {
    const taskId = crypto.randomUUID();
    vi.mocked(api.GET).mockResolvedValue({
      data: {
        id: taskId,
        title: "Send Q4 VAT return",
        notes: null,
        dueDate: null,
        completed: true,
      },
      error: undefined,
    } as never);
    vi.mocked(api.PATCH).mockResolvedValue({
      data: {
        id: taskId,
        title: "Send Q4 VAT return",
        notes: null,
        dueDate: null,
        completed: false,
      },
      error: undefined,
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderEditScreen(taskId);

    expect(await screen.findByText("Completed")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reopen task" }));

    await waitFor(() =>
      expect(api.PATCH).toHaveBeenCalledWith("/tasks/{id}/status", {
        params: { path: { id: taskId } },
        body: { completed: false },
      }),
    );
    expect(await screen.findByText("This task is not completed.")).toBeInTheDocument();
  });

  it("[AC-013] shows a message and keeps the task open when marking it complete fails", async () => {
    const taskId = crypto.randomUUID();
    vi.mocked(api.GET).mockResolvedValue({
      data: {
        id: taskId,
        title: "Send Q4 VAT return",
        notes: null,
        dueDate: null,
        completed: false,
      },
      error: undefined,
    } as never);
    vi.mocked(api.PATCH).mockResolvedValue({
      data: undefined,
      error: { detail: "Could not reach the server." },
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderEditScreen(taskId);

    expect(await screen.findByText("This task is not completed.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mark complete" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not mark this task complete. Try again.",
    );
    expect(screen.getByText("This task is not completed.")).toBeInTheDocument();
  });
});

describe("Task detail: delete a task", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.DELETE).mockReset();
  });

  it("[AC-015] deleting a task and confirming removes it and returns to the task list", async () => {
    const taskId = crypto.randomUUID();
    vi.mocked(api.GET).mockResolvedValue({
      data: {
        id: taskId,
        title: "Send Q4 VAT return",
        notes: null,
        dueDate: null,
        completed: false,
      },
      error: undefined,
    } as never);
    vi.mocked(api.DELETE).mockResolvedValue({ data: { deleted: true }, error: undefined } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderEditScreen(taskId);

    expect(await screen.findByDisplayValue("Send Q4 VAT return")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete task" }));
    expect(
      screen.getByText("Delete “Send Q4 VAT return”? It will not be recoverable."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete task" }));

    await waitFor(() =>
      expect(api.DELETE).toHaveBeenCalledWith("/tasks/{id}", { params: { path: { id: taskId } } }),
    );
    await waitFor(() => expect(screen.getByText("Tasks dashboard")).toBeInTheDocument());
  });

  it("[AC-016] cancelling the delete confirmation leaves the task unchanged", async () => {
    const taskId = crypto.randomUUID();
    vi.mocked(api.GET).mockResolvedValue({
      data: {
        id: taskId,
        title: "Send Q4 VAT return",
        notes: null,
        dueDate: null,
        completed: false,
      },
      error: undefined,
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderEditScreen(taskId);

    expect(await screen.findByDisplayValue("Send Q4 VAT return")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete task" }));
    expect(
      screen.getByText("Delete “Send Q4 VAT return”? It will not be recoverable."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Keep it" }));

    expect(api.DELETE).not.toHaveBeenCalled();
    expect(
      screen.queryByText("Delete “Send Q4 VAT return”? It will not be recoverable."),
    ).not.toBeInTheDocument();
    expect(screen.getByDisplayValue("Send Q4 VAT return")).toBeInTheDocument();
  });

  it("[AC-015] shows a message and keeps the task when the delete call fails", async () => {
    const taskId = crypto.randomUUID();
    vi.mocked(api.GET).mockResolvedValue({
      data: {
        id: taskId,
        title: "Send Q4 VAT return",
        notes: null,
        dueDate: null,
        completed: false,
      },
      error: undefined,
    } as never);
    vi.mocked(api.DELETE).mockResolvedValue({
      data: undefined,
      error: { detail: "Could not reach the server." },
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderEditScreen(taskId);

    expect(await screen.findByDisplayValue("Send Q4 VAT return")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete task" }));
    await user.click(screen.getByRole("button", { name: "Delete task" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not delete this task. Try again.",
    );
    expect(screen.getByDisplayValue("Send Q4 VAT return")).toBeInTheDocument();
  });
});

describe("Task detail: small phone screens", () => {
  beforeEach(() => {
    vi.mocked(api.POST).mockReset();
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.PUT).mockReset();
    vi.mocked(api.PATCH).mockReset();
    vi.mocked(api.DELETE).mockReset();
  });

  it("[AC-022] fits the card to the viewport instead of a fixed width wider than a small phone", () => {
    renderScreen();
    const card = screen
      .getByRole("heading", { name: "Write a new task" })
      .closest(".max-w-\\[720px\\]");
    expect(card).not.toBeNull();
    expect(card?.className).toMatch(/\bw-full\b|\bmx-auto\b/);
  });

  it("[AC-023] keeps the create control at a 44px touch target", () => {
    renderScreen();
    const createButton = screen.getByRole("button", { name: "Create task" });
    expect(createButton.className).toMatch(/min-h-\[44px\]/);
  });

  it("[AC-023] keeps the complete and delete controls reachable at a 44px touch target", async () => {
    const taskId = crypto.randomUUID();
    vi.mocked(api.GET).mockResolvedValue({
      data: {
        id: taskId,
        title: "Send Q4 VAT return",
        notes: null,
        dueDate: null,
        completed: false,
      },
      error: undefined,
    } as never);
    renderEditScreen(taskId);

    const markComplete = await screen.findByRole("button", { name: "Mark complete" });
    expect(markComplete.className).toMatch(/min-h-\[44px\]/);
    const deleteTask = screen.getByRole("button", { name: /Delete task/ });
    expect(deleteTask.className).toMatch(/min-h-\[44px\]/);
  });
});
