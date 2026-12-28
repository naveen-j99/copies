import { render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Screen from "./Tasks";
import { api } from "@/api/client";
import { setSessionToken } from "@/lib/api";

vi.mock("@/api/client", () => ({
  api: {
    GET: vi.fn(),
    POST: vi.fn(),
    PATCH: vi.fn(),
    DELETE: vi.fn(),
  },
}));

function renderScreen() {
  return render(
    <MemoryRouter initialEntries={["/tasks"]}>
      <Routes>
        <Route path="/tasks" element={<Screen />} />
        <Route path="/sign-in" element={<div>Sign in screen</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

// GET /tasks and GET /reminders are two different calls through the same mocked
// `api.GET`: this keeps each test's fixture for one endpoint from leaking into the
// other, the way the real client would never mix them up.
function mockApiGet({ tasks = [], reminders = [] } = {}) {
  vi.mocked(api.GET).mockImplementation(((path: string) => {
    if (path === "/reminders") {
      return Promise.resolve({ data: reminders, error: undefined });
    }
    return Promise.resolve({ data: tasks, error: undefined });
  }) as never);
}

describe("My tasks", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.mocked(api.POST).mockReset();
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.PATCH).mockReset();
    vi.mocked(api.DELETE).mockReset();
    mockApiGet();
  });

  it("[AC-006] offers a sign-out control that opens a confirmation before anything happens", async () => {
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    expect(screen.getByRole("dialog", { name: "Sign out of copies?" })).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();
  });

  it("[AC-006] confirming sign-out revokes the session, clears the saved token and returns to Sign in", async () => {
    const token = crypto.randomUUID();
    setSessionToken(token);
    vi.mocked(api.POST).mockResolvedValue({ data: {}, error: undefined } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    const dialog = screen.getByRole("dialog", { name: "Sign out of copies?" });
    await user.click(within(dialog).getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(api.POST).toHaveBeenCalledWith("/auth/logout"));
    expect(window.localStorage.getItem("session_token")).toBeNull();
    await waitFor(() => expect(screen.getByText("Sign in screen")).toBeInTheDocument());
  });

  it("[AC-006] still clears the session and returns to Sign in when the logout call fails", async () => {
    setSessionToken(crypto.randomUUID());
    vi.mocked(api.POST).mockResolvedValue({
      data: undefined,
      error: { detail: "Could not reach the server." },
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    const dialog = screen.getByRole("dialog", { name: "Sign out of copies?" });
    await user.click(within(dialog).getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(window.localStorage.getItem("session_token")).toBeNull());
    await waitFor(() => expect(screen.getByText("Sign in screen")).toBeInTheDocument());
  });

  it("[AC-006] staying signed in closes the dialog and keeps the saved token", async () => {
    const token = crypto.randomUUID();
    setSessionToken(token);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    await user.click(screen.getByRole("button", { name: "Stay signed in" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(window.localStorage.getItem("session_token")).toBe(token);
    expect(api.POST).not.toHaveBeenCalled();
  });

  it("[AC-017] lists each of the owner's tasks with its title and due date", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-100",
          title: "Send Q4 VAT return",
          notes: null,
          dueDate: "2026-12-23",
          completed: false,
        },
        {
          id: "t-101",
          title: "Book Gran's birthday dinner",
          notes: null,
          dueDate: "2026-12-25",
          completed: false,
        },
      ],
    });
    renderScreen();

    const first = await screen.findByText("Send Q4 VAT return");
    const firstRow = first.closest("li") as HTMLElement;
    expect(within(firstRow).getByText("Due tomorrow")).toBeInTheDocument();

    const second = screen.getByText("Book Gran's birthday dinner");
    const secondRow = second.closest("li") as HTMLElement;
    expect(within(secondRow).getByText("Due in 3 days")).toBeInTheDocument();
  });

  it("[AC-018] invites the owner to create their first task when they have none", async () => {
    mockApiGet();
    renderScreen();

    expect(await screen.findByText("Your list is clear")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Nothing is saved yet. Add a task with a title, notes and a due date, and it shows up here with its own due-date marker.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add your first task" })).toBeInTheDocument();
  });

  it("[AC-008] shows a newly created task as not completed with the details entered", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-200",
          title: "Send Q4 VAT return",
          notes: "Chase Mirela for the invoice",
          dueDate: "2026-12-23",
          completed: false,
        },
      ],
    });
    renderScreen();
    expect(await screen.findByText("Send Q4 VAT return")).toBeInTheDocument();
    expect(screen.getByText("Chase Mirela for the invoice")).toBeInTheDocument();
    const checkbox = screen.getByLabelText("Mark Send Q4 VAT return complete") as HTMLInputElement;
    expect(checkbox.checked).toBe(false);
  });

  it("[AC-010] shows a task saved without a due date as having no due date", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-201",
          title: "Replace the smoke alarm battery",
          notes: null,
          dueDate: null,
          completed: false,
        },
      ],
    });
    renderScreen();
    const title = await screen.findByText("Replace the smoke alarm battery");
    const row = title.closest("li") as HTMLElement;
    expect(within(row).getByText("No due date")).toBeInTheDocument();
  });

  it("[AC-019] highlights an open task whose due date is in the past as overdue", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-300",
          title: "Renew the parking permit",
          notes: null,
          dueDate: "2026-12-20",
          completed: false,
        },
      ],
    });
    renderScreen();
    await screen.findAllByText("Renew the parking permit");
    const title = screen.getByRole("button", { name: "Renew the parking permit" });
    const row = title.closest("li") as HTMLElement;
    expect(within(row).getByText("Overdue")).toBeInTheDocument();
    expect(within(row).queryByText("Due soon")).toBeNull();
  });

  it("[AC-020] highlights an open task whose due date is within the due-soon window as due soon", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-301",
          title: "Drop off the dry cleaning",
          notes: null,
          dueDate: "2026-12-24",
          completed: false,
        },
      ],
    });
    renderScreen();
    const title = await screen.findByText("Drop off the dry cleaning");
    const row = title.closest("li") as HTMLElement;
    expect(within(row).getByText("Due soon")).toBeInTheDocument();
    expect(within(row).queryByText("Overdue")).toBeNull();
  });

  it("[AC-021] shows a task with no due date without due-soon or overdue highlighting", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-302",
          title: "Replace the smoke alarm battery",
          notes: null,
          dueDate: null,
          completed: false,
        },
      ],
    });
    renderScreen();
    const title = await screen.findByText("Replace the smoke alarm battery");
    const row = title.closest("li") as HTMLElement;
    expect(within(row).queryByText("Overdue")).toBeNull();
    expect(within(row).queryByText("Due soon")).toBeNull();
  });

  it("[AC-021] shows a task with a due date well in the future without due-soon or overdue highlighting", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-303",
          title: "Plan next summer's holiday",
          notes: null,
          dueDate: "2027-06-01",
          completed: false,
        },
      ],
    });
    renderScreen();
    const title = await screen.findByText("Plan next summer's holiday");
    const row = title.closest("li") as HTMLElement;
    expect(within(row).queryByText("Overdue")).toBeNull();
    expect(within(row).queryByText("Due soon")).toBeNull();
  });

  it("[AC-019] does not highlight an overdue task as overdue once it is completed", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-304",
          title: "Return the library books",
          notes: null,
          dueDate: "2026-12-20",
          completed: true,
        },
      ],
    });
    renderScreen();
    const title = await screen.findByText("Return the library books");
    const row = title.closest("li") as HTMLElement;
    expect(within(row).queryByText("Overdue")).toBeNull();
    expect(within(row).queryByText("Due soon")).toBeNull();
    expect(within(row).getAllByText("Completed").length).toBeGreaterThan(0);
  });

  it("[AC-008] the list shows nothing is saved yet when there are no tasks", async () => {
    mockApiGet();
    renderScreen();
    expect(await screen.findByText("Your list is clear")).toBeInTheDocument();
  });

  it("[AC-013] marking a task complete shows it as completed and visually distinguished from open tasks", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-300",
          title: "Send Q4 VAT return",
          notes: null,
          dueDate: null,
          completed: false,
        },
      ],
    });
    vi.mocked(api.PATCH).mockResolvedValue({
      data: {
        id: "t-300",
        title: "Send Q4 VAT return",
        notes: null,
        dueDate: null,
        completed: true,
      },
      error: undefined,
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();

    const checkbox = (await screen.findByLabelText(
      "Mark Send Q4 VAT return complete",
    )) as HTMLInputElement;
    await user.click(checkbox);

    await waitFor(() =>
      expect(api.PATCH).toHaveBeenCalledWith("/tasks/{id}/status", {
        params: { path: { id: "t-300" } },
        body: { completed: true },
      }),
    );
    const title = await screen.findByText("Send Q4 VAT return");
    expect(title).toHaveStyle({ textDecoration: "line-through" });
    const row = title.closest("li") as HTMLElement;
    expect(within(row).getAllByText("Completed").length).toBeGreaterThan(0);
  });

  it("[AC-014] reopening a completed task returns it to the not-completed state", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-301",
          title: "Replace the smoke alarm battery",
          notes: null,
          dueDate: null,
          completed: true,
        },
      ],
    });
    vi.mocked(api.PATCH).mockResolvedValue({
      data: {
        id: "t-301",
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

    const checkbox = (await screen.findByLabelText(
      "Reopen Replace the smoke alarm battery",
    )) as HTMLInputElement;
    expect(checkbox.checked).toBe(true);
    await user.click(checkbox);

    await waitFor(() =>
      expect(api.PATCH).toHaveBeenCalledWith("/tasks/{id}/status", {
        params: { path: { id: "t-301" } },
        body: { completed: false },
      }),
    );
    await waitFor(() => expect(checkbox.checked).toBe(false));
    const title = screen.getByText("Replace the smoke alarm battery");
    expect(title).toHaveStyle({ textDecoration: "none" });
  });

  it("[AC-013] keeps the task open and shows a message when marking it complete fails", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-302",
          title: "Send Q4 VAT return",
          notes: null,
          dueDate: null,
          completed: false,
        },
      ],
    });
    vi.mocked(api.PATCH).mockResolvedValue({
      data: undefined,
      error: { detail: "Could not reach the server." },
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();

    const checkbox = (await screen.findByLabelText(
      "Mark Send Q4 VAT return complete",
    )) as HTMLInputElement;
    await user.click(checkbox);

    await waitFor(() => expect(api.PATCH).toHaveBeenCalled());
    await waitFor(() => expect(checkbox.checked).toBe(false));
    expect(await screen.findByText("Could not save that change. Try again.")).toBeInTheDocument();
  });

  it("[AC-015] deleting a task and confirming removes it and it no longer appears in the list", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-400",
          title: "Send Q4 VAT return",
          notes: null,
          dueDate: null,
          completed: false,
        },
      ],
    });
    vi.mocked(api.DELETE).mockResolvedValue({ data: { deleted: true }, error: undefined } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();

    await screen.findByText("Send Q4 VAT return");
    await user.click(screen.getByRole("button", { name: "Delete Send Q4 VAT return" }));
    expect(
      screen.getByText("Delete “Send Q4 VAT return”? It will not be recoverable."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete task" }));

    await waitFor(() =>
      expect(api.DELETE).toHaveBeenCalledWith("/tasks/{id}", {
        params: { path: { id: "t-400" } },
      }),
    );
    await waitFor(() => expect(screen.queryByText("Send Q4 VAT return")).not.toBeInTheDocument());
    expect(await screen.findByText("Deleted “Send Q4 VAT return”.")).toBeInTheDocument();
  });

  it("[AC-016] cancelling the delete confirmation leaves the task unchanged in the list", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-401",
          title: "Replace the smoke alarm battery",
          notes: null,
          dueDate: null,
          completed: false,
        },
      ],
    });
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();

    await screen.findByText("Replace the smoke alarm battery");
    await user.click(
      screen.getByRole("button", { name: "Delete Replace the smoke alarm battery" }),
    );
    expect(
      screen.getByText("Delete “Replace the smoke alarm battery”? It will not be recoverable."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Keep it" }));

    expect(api.DELETE).not.toHaveBeenCalled();
    expect(screen.getByText("Replace the smoke alarm battery")).toBeInTheDocument();
    expect(
      screen.queryByText("Delete “Replace the smoke alarm battery”? It will not be recoverable."),
    ).not.toBeInTheDocument();
  });

  it("[AC-015] shows a message and keeps the task when the delete call fails", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-402",
          title: "Send Q4 VAT return",
          notes: null,
          dueDate: null,
          completed: false,
        },
      ],
    });
    vi.mocked(api.DELETE).mockResolvedValue({
      data: undefined,
      error: { detail: "Could not reach the server." },
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();

    await screen.findByText("Send Q4 VAT return");
    await user.click(screen.getByRole("button", { name: "Delete Send Q4 VAT return" }));
    await user.click(screen.getByRole("button", { name: "Delete task" }));

    await waitFor(() => expect(api.DELETE).toHaveBeenCalled());
    expect(await screen.findByText("Could not delete this task. Try again.")).toBeInTheDocument();
    expect(screen.getByText("Send Q4 VAT return")).toBeInTheDocument();
  });

  it("[AC-024] shows an in-app reminder for an open task whose due date has arrived or passed", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-500",
          title: "Send Q4 VAT return",
          notes: null,
          dueDate: "2026-12-20",
          completed: false,
        },
      ],
      reminders: [{ taskId: "t-500", title: "Send Q4 VAT return", dueDate: "2026-12-20" }],
    });
    renderScreen();

    expect(await screen.findByText("1 task is due now")).toBeInTheDocument();
    const banner = screen.getByRole("region", { name: "1 task is due now" });
    expect(within(banner).getByText("Send Q4 VAT return")).toBeInTheDocument();
  });

  it("[AC-026] shows no due reminder when the owner has no tasks that are due", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-501",
          title: "Book Gran's birthday dinner",
          notes: null,
          dueDate: "2026-12-25",
          completed: false,
        },
      ],
      reminders: [],
    });
    renderScreen();

    await screen.findByText("Book Gran's birthday dinner");
    expect(screen.queryByText("1 task is due now")).not.toBeInTheDocument();
    expect(
      screen.getByText("No task is due right now. The next one lands on 23 December."),
    ).toBeInTheDocument();
  });

  it("[AC-025] marking the reminded task complete removes its in-app reminder", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-502",
          title: "Renew the parking permit",
          notes: null,
          dueDate: "2026-12-20",
          completed: false,
        },
      ],
      reminders: [{ taskId: "t-502", title: "Renew the parking permit", dueDate: "2026-12-20" }],
    });
    vi.mocked(api.PATCH).mockResolvedValue({
      data: {
        id: "t-502",
        title: "Renew the parking permit",
        notes: null,
        dueDate: "2026-12-20",
        completed: true,
      },
      error: undefined,
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();

    await screen.findByText("1 task is due now");
    const banner = screen.getByRole("region", { name: "1 task is due now" });
    await user.click(within(banner).getByRole("button", { name: "Mark complete" }));

    await waitFor(() =>
      expect(api.PATCH).toHaveBeenCalledWith("/tasks/{id}/status", {
        params: { path: { id: "t-502" } },
        body: { completed: true },
      }),
    );
    await waitFor(() => expect(screen.queryByText("1 task is due now")).not.toBeInTheDocument());
    expect(
      screen.getByText("No task is due right now. The next one lands on 23 December."),
    ).toBeInTheDocument();
  });

  it("[AC-025] dismissing the reminder removes it without completing the task", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-503",
          title: "Renew the parking permit",
          notes: null,
          dueDate: "2026-12-20",
          completed: false,
        },
      ],
      reminders: [{ taskId: "t-503", title: "Renew the parking permit", dueDate: "2026-12-20" }],
    });
    vi.mocked(api.POST).mockResolvedValue({ data: { dismissed: true }, error: undefined } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();

    await screen.findByText("1 task is due now");
    const banner = screen.getByRole("region", { name: "1 task is due now" });
    await user.click(within(banner).getByRole("button", { name: "Dismiss" }));

    await waitFor(() =>
      expect(api.POST).toHaveBeenCalledWith("/reminders/{task_id}/dismiss", {
        params: { path: { task_id: "t-503" } },
      }),
    );
    await waitFor(() => expect(screen.queryByText("1 task is due now")).not.toBeInTheDocument());
    expect(screen.getByText("Renew the parking permit")).toBeInTheDocument();
    expect(
      screen.getByText("Reminder dismissed. The task stays open in your list."),
    ).toBeInTheDocument();
  });

  it("[AC-025] shows an error and keeps the reminder when dismissing it fails", async () => {
    mockApiGet({
      tasks: [
        {
          id: "t-504",
          title: "Renew the parking permit",
          notes: null,
          dueDate: "2026-12-20",
          completed: false,
        },
      ],
      reminders: [{ taskId: "t-504", title: "Renew the parking permit", dueDate: "2026-12-20" }],
    });
    vi.mocked(api.POST).mockResolvedValue({
      data: undefined,
      error: { detail: "Could not reach the server." },
    } as never);
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    renderScreen();

    await screen.findByText("1 task is due now");
    const banner = screen.getByRole("region", { name: "1 task is due now" });
    await user.click(within(banner).getByRole("button", { name: "Dismiss" }));

    await waitFor(() => expect(api.POST).toHaveBeenCalled());
    expect(
      await screen.findByText("Could not dismiss this reminder. Try again."),
    ).toBeInTheDocument();
    expect(screen.getByText("1 task is due now")).toBeInTheDocument();
  });
});

describe("My tasks: small phone screens", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.mocked(api.POST).mockReset();
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.PATCH).mockReset();
    vi.mocked(api.DELETE).mockReset();
    mockApiGet({
      tasks: [
        {
          id: "t-600",
          title: "Renew the parking permit",
          notes: "Check the council portal",
          dueDate: "2026-12-20",
          completed: false,
        },
      ],
    });
  });

  it("[AC-022] lays the list out in a single column with no fixed width wider than a small phone", async () => {
    renderScreen();
    await screen.findByText("Renew the parking permit");

    // The columns that carry the task list and the due-date ladder side by side on
    // a wide screen collapse to a single column (no lg:* override) until lg:, so a
    // 360px-wide phone never has to scroll sideways to read either of them.
    const listSection = screen.getByRole("heading", { name: "Your tasks" }).closest("section");
    expect(listSection?.className).toMatch(/lg:col-span-2/);
    expect(listSection?.className).not.toMatch(/\bw-\[\d/);

    // Nothing in the row carries a fixed pixel width that would force a horizontal
    // scrollbar once the viewport is narrower than that width.
    const row = screen.getByText("Renew the parking permit").closest("li");
    expect(row?.innerHTML).not.toMatch(/w-\[[3-9]\d{2}px\]|w-\[\d{4,}px\]/);
  });

  it("[AC-023] gives the complete checkbox a full 44px touch target, not just its visible box", async () => {
    renderScreen();
    await screen.findByText("Renew the parking permit");

    const checkbox = screen.getByRole("checkbox", {
      name: "Mark Renew the parking permit complete",
    });
    const hitArea = checkbox.closest("label");
    expect(hitArea).not.toBeNull();
    expect(hitArea?.className).toMatch(/h-\[44px\]/);
    expect(hitArea?.className).toMatch(/w-\[44px\]/);
  });

  it("[AC-023] keeps the edit and delete controls at a 44px touch target", async () => {
    renderScreen();
    await screen.findByText("Renew the parking permit");

    const editButton = screen.getByRole("button", { name: "Edit Renew the parking permit" });
    const deleteButton = screen.getByRole("button", {
      name: "Delete Renew the parking permit",
    });
    expect(editButton.className).toMatch(/min-h-\[44px\]/);
    expect(editButton.className).toMatch(/min-w-\[44px\]/);
    expect(deleteButton.className).toMatch(/min-h-\[44px\]/);
    expect(deleteButton.className).toMatch(/min-w-\[44px\]/);
  });

  it("[AC-023] keeps the New task control reachable with a 44px touch target", async () => {
    renderScreen();
    await screen.findByText("Renew the parking permit");

    const newTask = screen.getByRole("button", { name: /New task/ });
    expect(newTask.className).toMatch(/min-h-\[44px\]/);
  });
});
