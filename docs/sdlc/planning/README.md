# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Single-owner app protected by email/password sign-in; no public sign-up or multi-user roles. Session security (expiry, sign-out, hashed passwords) is expressed as owner-verifiable outcomes.

Scope assumption: login is single-user email/password with one pre-provisioned owner account; no registration flow or roles exist.

**Related:** US-001, US-002, US-003

### EPIC-002 · approved · source: planning:EPIC-002

Core task management for the single owner: create, edit, complete/reopen, and delete tasks. Each task has a title, optional notes/description, optional due date, and completed status.

Scope assumption: lists/categories, priorities/tags, and recurring tasks are explicitly excluded from this initial version.

**Related:** US-004, US-005, US-006, US-007

### EPIC-003 · approved · source: planning:EPIC-003

A single personal dashboard lists the owner's tasks with due dates, visually highlighting due-soon and overdue items so the owner can prioritise. Layout is responsive for mobile browser use.

Scope assumption: delivered as a responsive web app rather than a native mobile or desktop app.

**Related:** US-008, US-009, US-010

### EPIC-004 · approved · source: planning:EPIC-004

When a task becomes due, the owner sees an in-app reminder so they do not miss it. Reminder delivery is scoped to in-app only for this version.

Known conflict recorded in the input: the original confirmed understanding described reminders delivered by both email and in-app, but for this delivery scope email has been removed from the stack. Reminders are in-app only; email, SMS, and native push reminders are out of scope for this version.

**Related:** US-011

### SPRINT-1 · approved · source: plan:Sprint 1

Sprint 1 targets EPIC-001 (Secure Owner Login) with 30 points capacity.

Items: EPIC-001 (epic, unassigned role); US-002 Owner credentials stored securely (3 pts, backend-agent); US-001 Sign in to access private tasks (5 pts, backend-agent); US-003 Sign out and session expiry (3 pts, backend-agent). Sum of estimated story points: 11 of 30 capacity.

**Related:** EPIC-001, US-001, US-002, US-003

### SPRINT-2 · approved · source: plan:Sprint 2

Sprint 2 targets EPIC-002 (Managing Tasks) with 30 points capacity.

Items: EPIC-002 (epic, unassigned role); US-004 Create a task (5 pts, backend-agent); US-005 Edit a task (3 pts, backend-agent); US-006 Mark a task complete or reopen it (2 pts, backend-agent); US-007 Delete a task (2 pts, backend-agent). Sum of estimated story points: 12 of 30 capacity.

**Related:** EPIC-002, US-004, US-005, US-006, US-007

### SPRINT-3 · approved · source: plan:Sprint 3

Sprint 3 combines EPIC-003 (Personal Task Dashboard) and EPIC-004 (In-App Due Reminders) with 30 points capacity.

Items: EPIC-003 and EPIC-004 (epics, unassigned role); US-008 View personal task list with due dates (5 pts, frontend-agent); US-009 Highlight due-soon and overdue tasks (3 pts, frontend-agent); US-010 Use the app in a mobile browser (3 pts, frontend-agent); US-011 See an in-app reminder when a task is due (8 pts, integration-agent), broken into unestimated sub-tasks: US-011-T1 Implement due-date check job in reminder worker (backend-agent), US-011-T2 Wire Redis queue for scheduled reminder checks (devops-agent), US-011-T3 Implement GET /reminders and dismiss endpoint (backend-agent), US-011-T4 Build in-app reminder badge and dismiss control (frontend-agent). Sum of estimated story points: 19 of 30 capacity (sub-tasks unestimated).

**Related:** EPIC-003, EPIC-004, US-008, US-009, US-010, US-011

### SPRINT-4 · approved · source: plan:Sprint 4

Sprint 4 is planned for non-functional requirements and validation work, with 30 points capacity.

No backlog items are listed against this sprint goal in the provided plan input.
<!-- sdlc:auto:end narrative -->
