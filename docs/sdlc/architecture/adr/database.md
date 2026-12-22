<!-- sdlc:auto:start adr -->
# ADR-0003: Use PostgreSQL 16 for Database

Status: Accepted  
Date: 2026-12-22

## Context and Problem Statement

Which Database technology does the project use? Decided in architecture v1.

## Considered Options

- PostgreSQL 16
- SQLite
- MySQL

## Decision Outcome

Chosen option: PostgreSQL 16, because PostgreSQL 16 durably stores the owner, sessions and tasks without data loss and handles one person's list for years; it also enforces the single-owner constraint and timestamp-based due/expiry queries.

## Consequences

Slightly heavier than SQLite for a one-user app, but gives reliable always-on hosting and encrypted-at-rest storage of the hashed credential.
<!-- sdlc:auto:end adr -->