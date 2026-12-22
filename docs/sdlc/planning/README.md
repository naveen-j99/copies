# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### PLAN-EPIC-001 · approved · source: planning:EPIC-001

Secure, single-owner email/password login protecting the owner's private tasks, with verifiable session expiry and hashed password storage.

Assumption: login is single-user email/password with one pre-provisioned owner account; no public sign-up or registration flow, and no multi-user roles.

**Related:** US-001, US-002, US-003

### PLAN-EPIC-002 · approved · source: planning:EPIC-002

Core task management for the single owner: create, edit, complete/reopen, and delete tasks with title, optional notes/due date, and completed status.

Assumption: lists/categories, priorities/tags, and recurring tasks are excluded from this initial version.

**Related:** US-004, US-005, US-006, US-007

### PLAN-EPIC-003 · approved · source: planning:EPIC-003

A single responsive dashboard lists the owner's tasks with due dates, visually highlighting due-soon and overdue items for a mobile browser.

Assumption: delivered as a responsive web app rather than a native mobile or desktop app.

**Related:** US-008, US-009, US-010

### PLAN-EPIC-004 · approved · source: planning:EPIC-004

In-app reminder shown when a task becomes due, so the owner doesn't miss it while using the app.

Assumption/conflict note: the original confirmed understanding described reminders delivered by both email and in-app; for this delivery scope email was removed from the approved stack, so reminders are in-app only. This conflict between the original understanding and the final scope is recorded here per the planning input.

**Related:** US-011
<!-- sdlc:auto:end narrative -->
