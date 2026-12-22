# Sprint Plan

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start sprints -->
## Sprint 1: Sprint 1

EPIC-001 Secure Owner Login

Capacity: 30 points · Committed: 11

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-002 | Story | Owner credentials stored securely | 3 | backend-agent | — |
| US-001 | Story | Sign in to access private tasks | 5 | backend-agent | US-002 |
| US-003 | Story | Sign out and session expiry | 3 | backend-agent | US-001 |

## Sprint 2: Sprint 2

EPIC-002 Managing Tasks

Capacity: 30 points · Committed: 12

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-004 | Story | Create a task | 5 | backend-agent | US-001 |
| US-005 | Story | Edit a task | 3 | backend-agent | US-004 |
| US-006 | Story | Mark a task complete or reopen it | 2 | backend-agent | US-004 |
| US-007 | Story | Delete a task | 2 | backend-agent | US-004 |

## Sprint 3: Sprint 3

EPIC-003 Personal Task Dashboard + EPIC-004 In-App Due Reminders

Capacity: 30 points · Committed: 16

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-008 | Story | View personal task list with due dates | 5 | frontend-agent | US-004 |
| US-009 | Story | Highlight due-soon and overdue tasks | 3 | frontend-agent | US-008 |
| US-011 | Story | See an in-app reminder when a task is due | 8 | integration-agent | US-004, US-008 |
| ↳ US-011-T1 | Task | Implement due-date check job in reminder worker | — | backend-agent | — |
| ↳ US-011-T2 | Task | Wire Redis queue for scheduled reminder checks | — | devops-agent | — |
| ↳ US-011-T3 | Task | Implement GET /reminders and dismiss endpoint | — | backend-agent | — |
| ↳ US-011-T4 | Task | Build in-app reminder badge and dismiss control | — | frontend-agent | — |

## Sprint 4: Sprint 4

Non-functional requirements and validation

Capacity: 30 points · Committed: 3

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-010 | Story | Use the app in a mobile browser | 3 | frontend-agent | US-008 |

## Unscheduled

_Nothing unscheduled._
<!-- sdlc:auto:end sprints -->
