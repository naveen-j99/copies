# Data Model

<!-- sdlc:auto:start entities -->
### owner

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| email | citext | False | — | False |
| password_hash | text | False | — | False |
| created_at | timestamptz | False | — | False |

### session

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| owner_id | uuid | False | owner.id | False |
| token_hash | text | False | — | False |
| created_at | timestamptz | False | — | False |
| expires_at | timestamptz | False | — | False |
| revoked_at | timestamptz | False | — | True |

### task

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| owner_id | uuid | False | owner.id | False |
| title | text | False | — | False |
| notes | text | False | — | True |
| due_date | timestamptz | False | — | True |
| completed | boolean | False | — | False |
| reminder_dismissed_at | timestamptz | False | — | True |
| created_at | timestamptz | False | — | False |
| updated_at | timestamptz | False | — | False |
<!-- sdlc:auto:end entities -->

<!-- sdlc:auto:start relationships -->
| Source | Target | Type |
|---|---|---|
| owner | session | one-to-many |
| owner | task | one-to-many |
<!-- sdlc:auto:end relationships -->

<!-- sdlc:auto:start er-diagram -->
```mermaid
erDiagram
  owner {
    uuid id PK
    citext email
    text password_hash
    timestamptz created_at
  }
  session {
    uuid id PK
    uuid owner_id FK
    text token_hash
    timestamptz created_at
    timestamptz expires_at
    timestamptz revoked_at
  }
  task {
    uuid id PK
    uuid owner_id FK
    text title
    text notes
    timestamptz due_date
    boolean completed
    timestamptz reminder_dismissed_at
    timestamptz created_at
    timestamptz updated_at
  }
  owner ||--o{ session : "one-to-many"
  owner ||--o{ task : "one-to-many"
```
<!-- sdlc:auto:end er-diagram -->
