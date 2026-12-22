# Product Requirements

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Summary

### REQ-TECH-001 · approved · source: requirements:technology stack

Product owner approved an exact technology stack: FastAPI backend, PostgreSQL database, React frontend, hosted on AWS.

- Backend: FastAPI 0.115 -- lightweight Python backend to save tasks, check logins, and trigger reminders via a background job.
- Cloud: AWS -- always-on hosting so reminders fire and tasks are reachable from any mobile browser; low tiers keep a one-user app cheap.
- Database: PostgreSQL 16 -- reliably stores tasks (title, notes, due date, completed status) and the single login; durable for years of single-user data.
- Frontend: React 19 -- responsive single-page app for interactive task lists, due-date pickers, and in-app reminder badges.
Design is to proceed against exactly these versions, no substitutions.

### REQ-SVC-001 · approved · source: requirements:services

One runtime service approved: Redis used as a queue to run the scheduled due-date/reminder check.

- Queue: Redis as a queue (container redis:7-alpine) -- background worker checks due dates and triggers in-app reminders without the owner needing to refresh the page.
Required API key/config: REDIS_URL.

**Related:** NFR-007

### REQ-SCOPE-001 · approved · source: requirements:scope

Delivery scope is lightweight, single-owner task management with in-app reminders only; native mobile apps and email delivery are explicitly excluded.

In scope: single-owner login protecting private tasks; create/edit/delete tasks; mark complete/reopen; personal dashboard listing tasks with due dates; due-soon and overdue highlighting; responsive mobile layout; single-user email/password login with no public sign-up.
Out of scope: native mobile app (iOS/Android) with system push notifications -- replaced by responsive web app with in-app reminders; email delivery (SendGrid was removed from the approved stack).

### REQ-FEAT-001 · approved · source: requirements:Sign-in & accounts

Single pre-provisioned owner signs in with email and password to reach a private dashboard; no public sign-up exists.

- Sign in with email and password: owner signs in and is taken to their dashboard; wrong email or password fails sign-in with a generic error that does not reveal which field was wrong.
- Single owner account only: one pre-provisioned account; no public sign-up or registration flow exists for other users.
- Sign out and end session: owner can sign out to end the session; session also expires after a period of inactivity, after which sign-in is required again.

**Related:** NFR-001, NFR-002, NFR-003, NFR-004, NFR-005

### REQ-FEAT-002 · approved · source: requirements:Managing tasks

Owner can create, edit, complete/reopen, and delete tasks, each with a required title and optional notes/due date.

- Create a task: required title, optional notes and due date; missing title blocks save with a message; new tasks appear as not completed; no due date shows as no due date.
- Edit a task: title, notes and due date can be changed and saved; clearing the title blocks save with a message.
- Complete or reopen a task: open tasks can be marked complete (visually distinguished); completed tasks can be reopened to not-completed.
- Delete a task: deletion requires confirmation; cancelling leaves the task unchanged; confirmed deletion removes it from the list.

### REQ-FEAT-003 · approved · source: requirements:Task dashboard

A single dashboard lists all owner tasks with due dates, with visual highlighting for due-soon and overdue items.

- Personal task dashboard: shows all tasks with title and due date where set; empty-state message invites creating the first task when none exist.
- Due-soon and overdue highlighting: open tasks past their due date are highlighted overdue; open tasks within the due-soon window are highlighted due soon; tasks with no due date or a far-future date show no highlighting.

**Related:** NFR-006

### REQ-FEAT-004 · approved · source: requirements:Due reminders

While the owner is using the app, an in-app reminder appears for tasks whose due date has arrived or passed.

In-app due reminders: shown when an open task's due date has arrived or passed and the owner is signed in and active; the reminder stops once the task is completed or dismissed; no reminders appear when nothing is due.

**Related:** NFR-008

### NFR-001 · approved · source: requirements:NFR-001

[security] Owner password must be stored hashed, never in plain text.

The owner's password must be stored in hashed form and never stored or displayed in plain text, so the credential cannot be read even if the stored data is inspected.

### NFR-002 · approved · source: requirements:NFR-002

[security] Sessions must end on sign-out and expire after inactivity.

A signed-in session must end when the owner signs out and must expire after a period of inactivity, after which the owner is prompted to sign in again before viewing any tasks.

### NFR-003 · approved · source: requirements:NFR-003

[security] Dashboard access requires authentication.

An unauthenticated visitor who tries to open the task dashboard directly must be redirected to the sign-in page and must not see any tasks.

### NFR-004 · approved · source: requirements:NFR-004

[security] Failed login errors must not reveal which field was wrong.

A failed sign-in must show an error that does not reveal whether the email or the password was the incorrect field.

### NFR-005 · approved · source: requirements:NFR-005

[privacy] Tasks are private to the single owner; no sharing or multi-user access.

Tasks belong to one owner and must be visible and manageable only after signing in as that owner; there is no sharing, multi-user access or public sign-up.

### NFR-006 · approved · source: requirements:NFR-006

[usability] App must be fully usable on a small phone screen.

The dashboard, task list, due dates and highlighting must be readable and usable on a small phone screen without horizontal scrolling, and controls to create, edit, complete and delete tasks must be reachable and operable by touch.

### NFR-007 · approved · source: requirements:NFR-007

[availability] App and background worker must stay always-on so reminders fire.

The app must be hosted so it stays reachable from any mobile browser and the background worker keeps checking due dates, so in-app reminders appear when tasks become due.

### NFR-008 · approved · source: requirements:NFR-008

[availability] Accepted risk: reminders are in-app only, not delivered if the app isn't open.

Reminders are shown only inside the app while the owner is signed in and using it; email, SMS and native push reminders are deliberately out of scope for this version, so the owner will not be notified of due tasks unless they open the app. Accepted risk, recorded per requirements input.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start summary -->
**Requirements version:** v1  
**Delivery scope:** lightweight  
**Approved:** 2026-12-22

**Capabilities in scope:** Single-owner login to protect private tasks, Create a task with title, notes and due date, Edit an existing task, Mark a task complete or reopen it, Delete a task, Personal task list dashboard, Due dates shown on each task, Due-soon and overdue highlighting in the list, Responsive layout for mobile browsers, Single-user email and password login with no public sign-up

**Approved technology stack:**

| Layer | Choice | Rationale |
|---|---|---|
| backend | FastAPI | The server's job here is modest: save tasks, check logins, and trigger reminders when a due date arrives. FastAPI is a lightweight Python backend that covers all of that with little code, and pairs cleanly with a background job that sends your email reminders. |
| cloud | AWS | You need somewhere always-on to host the app so reminders fire and your tasks are reachable from any mobile browser. AWS runs this reliably and its free/low tiers keep a one-user app very cheap, matching your free, no-payments product. |
| database | PostgreSQL | You need to reliably store your tasks -- title, notes, due date, completed status -- and your single login. PostgreSQL does this dependably and will not lose data, and comfortably handles one person's task list for years. |
| frontend | React | Your app is a responsive web page that works well in a mobile browser, with interactive task lists, due-date pickers, and in-app reminder badges that update as you complete tasks. React handles exactly this kind of live, single-page interaction and is the platform's standard for it. |
<!-- sdlc:auto:end summary -->

<!-- sdlc:auto:start epics -->
## EPIC-001: Secure Owner Login

The app is used by a single owner managing their own private tasks. Access is protected by a simple email/password login so only the owner can see their tasks. There is no public sign-up, no multi-user accounts, and no roles. Sign-in and session security are expressed as outcomes the owner can verify: sessions expire, signing out ends the session, and passwords are stored hashed.

Assumption: Login is single-user email/password with a single pre-provisioned owner account; there is no public sign-up or registration flow for other users, and no multi-user roles.

### US-001: Sign in to access private tasks

**Priority:** critical

> As a owner, I want to sign in with my email and password, so that only I can see and manage my private tasks.

| ID | Given | When | Then |
|---|---|---|---|
| AC-001 | I am on the sign-in page and not signed in | I enter my correct email and password and submit | I am signed in and taken to my personal task dashboard |
| AC-002 | I am on the sign-in page | I enter an incorrect email or password and submit | I am not signed in and I see an error message that does not reveal which field was wrong |
| AC-003 | I am not signed in | I try to open the task dashboard directly | I am redirected to the sign-in page and cannot see any tasks |

### US-002: Owner credentials stored securely

**Priority:** high

> As a owner, I want my password to be stored securely and my account to be the only one, so that my tasks stay private and my credentials are protected.

| ID | Given | When | Then |
|---|---|---|---|
| AC-004 | the owner account exists | the stored credentials are inspected | the password is stored in hashed form and never stored or displayed in plain text |
| AC-005 | the app is deployed | a visitor looks for a way to register a new account | no public sign-up or registration option is available because the app is single-user |

### US-003: Sign out and session expiry

**Priority:** high

> As a owner, I want my session to end when I sign out and to expire after a period of inactivity, so that my tasks are not left accessible on a shared or forgotten device.

| ID | Given | When | Then |
|---|---|---|---|
| AC-006 | I am signed in | I choose to sign out | my session ends and I must sign in again to view my tasks |
| AC-007 | I am signed in and leave the app idle beyond the session lifetime | I next try to use the app | my session has expired and I am prompted to sign in again |

## EPIC-002: Managing Tasks

Core task management for the single owner: creating, editing, completing/reopening, and deleting tasks. Each task has at least a title, optional notes/description, an optional due date, and a completed status.

Assumption: Lists/categories, priorities/tags, and recurring tasks are excluded from this initial version.

### US-004: Create a task

**Priority:** critical

> As a owner, I want to create a task with a title, optional notes and an optional due date, so that I can capture things I need to do.

| ID | Given | When | Then |
|---|---|---|---|
| AC-008 | I am signed in on my dashboard | I create a task with a title, optional notes and an optional due date | the new task appears in my task list as not completed with the details I entered |
| AC-009 | I am creating a task | I try to save without a title | the task is not saved and I see a message that a title is required |
| AC-010 | I am creating a task | I save without entering a due date | the task is saved with no due date and shown in the list without a due date |

### US-005: Edit a task

**Priority:** high

> As a owner, I want to edit an existing task's title, notes and due date, so that I can keep my tasks accurate as things change.

| ID | Given | When | Then |
|---|---|---|---|
| AC-011 | I have an existing task | I change its title, notes or due date and save | the task shows the updated details in my list |
| AC-012 | I am editing a task | I clear the title and try to save | the change is not saved and I see a message that a title is required |

### US-006: Mark a task complete or reopen it

**Priority:** high

> As a owner, I want to mark a task complete and reopen it if needed, so that I can track what I have finished and correct mistakes.

| ID | Given | When | Then |
|---|---|---|---|
| AC-013 | I have a task that is not completed | I mark it complete | the task is shown as completed and visually distinguished from open tasks |
| AC-014 | I have a task that is completed | I reopen it | the task returns to the not-completed state |

### US-007: Delete a task

**Priority:** medium

> As a owner, I want to delete a task I no longer need, so that my list stays relevant and uncluttered.

| ID | Given | When | Then |
|---|---|---|---|
| AC-015 | I have a task in my list | I delete it and confirm | the task is removed and no longer appears in my list |
| AC-016 | I choose to delete a task | I cancel the confirmation | the task remains unchanged in my list |

## EPIC-003: Personal Task Dashboard

A single personal dashboard listing the owner's tasks with their due dates. Tasks that are due soon or overdue are visually highlighted so the owner can prioritise. The layout is responsive so it works well in a mobile browser.

Assumption: Delivered as a responsive web app rather than a native mobile or desktop app.

### US-008: View personal task list with due dates

**Priority:** critical

> As a owner, I want to see all my tasks with their due dates on one dashboard, so that I have a clear overview of what I need to do.

| ID | Given | When | Then |
|---|---|---|---|
| AC-017 | I am signed in and have tasks | I open my dashboard | I see my tasks listed, each showing its title and due date where one is set |
| AC-018 | I am signed in and have no tasks | I open my dashboard | I see an empty-state message inviting me to create my first task |

### US-009: Highlight due-soon and overdue tasks

**Priority:** high

> As a owner, I want due-soon and overdue tasks to be visually highlighted, so that I can see at a glance what needs attention.

| ID | Given | When | Then |
|---|---|---|---|
| AC-019 | I have an open task whose due date is in the past | I view my dashboard | that task is highlighted as overdue |
| AC-020 | I have an open task whose due date is within the due-soon window | I view my dashboard | that task is highlighted as due soon |
| AC-021 | I have a task with no due date or a due date well in the future | I view my dashboard | that task is shown without due-soon or overdue highlighting |

### US-010: Use the app in a mobile browser

**Priority:** high

> As a owner, I want the app to adapt to small screens, so that I can manage my tasks comfortably on my phone.

| ID | Given | When | Then |
|---|---|---|---|
| AC-022 | I open the app in a mobile browser | the dashboard loads on a small screen | the task list, due dates and highlighting are readable and usable without horizontal scrolling |
| AC-023 | I am using the app on a phone | I create, edit, complete or delete a task | the relevant controls are reachable and operable with touch |

## EPIC-004: In-App Due Reminders

When a task is due, the app shows the owner an in-app reminder so they do not miss it.

Assumption: The confirmed understanding described reminders delivered by both email and in-app. For this delivery scope email has been removed from the stack, so reminders are delivered in-app only; email (and SMS/native push) reminders are out of scope for this version. This is a known conflict with the original understanding and is recorded here.

### US-011: See an in-app reminder when a task is due

**Priority:** high

> As a owner, I want to see a reminder inside the app when a task becomes due, so that I act on tasks on time without relying on external notifications.

| ID | Given | When | Then |
|---|---|---|---|
| AC-024 | I have an open task with a due date that has arrived or passed | I am signed in and using the app | I see an in-app reminder indicating that the task is due |
| AC-025 | a task's reminder is showing | I mark the task complete or dismiss the reminder | the in-app reminder for that task no longer appears |
| AC-026 | I have no tasks that are due | I use the app | no due reminders are shown |
<!-- sdlc:auto:end epics -->
