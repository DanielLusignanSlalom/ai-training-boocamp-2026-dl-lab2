# Functional Requirements

## Overview

This document defines the core functional requirements for the TODO task management application.

---

## FR-01 — Create a Task

**Description:** A user can add a new TODO task by providing the following fields:

| Field | Type | Required | Description |
|---|---|---|---|
| `Title` | String | Yes | Short name for the task |
| `Description` | String | No | Detailed description of the task |
| `Category` | String | Yes | Group/label used to classify the task |
| `DueDate` | Date | Yes | Deadline by which the task should be completed |
| `DependOnTask` | Task Reference | No | Another task this task depends on (optional link) |
| `Done` | Boolean | Yes | Indicates whether the task is completed (default: `false`) |
| `DoneDate` | Date | No | Date the task was marked as done (set automatically when `Done` is set to `true`) |

---

## FR-02 — List and Sort Tasks

**Description:** Tasks are displayed in a list view. The list supports the following sort behaviors:

- **Primary sort:** by `DueDate` (ascending — earliest due date first)
- **Secondary sort:** by `Category` (alphabetical)

Both sort orders can be combined so that tasks are grouped by category and ordered by due date within each group.

---

## FR-03 — Edit a Task

**Description:** A user can edit any field of an existing task at any time. Changes are saved and immediately reflected in the task list. When `Done` is set to `true`, the `DoneDate` is automatically recorded.

---

## FR-04 — Delete a Task

**Description:** A user can permanently delete a task. Before deletion, the application must ask for confirmation to prevent accidental removal. Deleting a task that is referenced by another task's `DependOnTask` field must notify the user of the dependency.

---

## FR-05 — Transfer a Task to Another User

**Description:** A user can transfer ownership of a task to another registered user of the application. The recipient user becomes the new owner and the task appears in their task list. The original owner no longer sees the task after the transfer is confirmed.

---

## FR-06 — Mark a Task as Done

**Description:** A user can mark a task as completed by toggling the `Done` field to `true`. When this happens:

- `DoneDate` is automatically set to the current date.
- The task remains visible in the list but is visually distinguished (e.g., strikethrough or greyed out).
- A task with an incomplete `DependOnTask` dependency should warn the user before being marked as done.

---

## Non-Functional Constraints (Summary)

- All task operations (create, edit, delete, transfer) must be performed by an authenticated user.
- Task ownership is enforced: only the owner can edit, delete, or transfer their tasks.
- `DoneDate` is read-only and set only by the system when `Done` transitions to `true`.

---

## Implementation Notes (updated March 2026)

| Concern | Solution |
|---|---|
| Backend | Node.js + Express REST API |
| Database | SQLite via `better-sqlite3` — embedded, portable, no external server |
| Frontend | React 18 (Create React App) |
| User session | `localStorage` — persists across browser reloads, cleared on logout |
| Responsive UI | CSS custom properties + Flexbox/Grid, mobile breakpoint at 600 px |
| Sort | Primary: `DueDate ASC`; Secondary: `Category ASC` (switchable via toolbar) |
| Task transfer | `POST /api/tasks/:id/transfer` — new owner sees task, former owner loses it |
