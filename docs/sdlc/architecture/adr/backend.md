<!-- sdlc:auto:start adr -->
# ADR-0002: Use FastAPI 0.115 for Backend

Status: Accepted  
Date: 2026-12-22

## Context and Problem Statement

Which Backend technology does the project use? Decided in architecture v1.

## Considered Options

- FastAPI 0.115
- Flask
- Django

## Decision Outcome

Chosen option: FastAPI 0.115, because FastAPI 0.115 covers the modest surface -- verify logins, issue/revoke opaque session tokens, CRUD tasks, and host the arq worker -- with little code and typed request/response models.

## Consequences

Async worker and web run as separate processes sharing one codebase; both must point at the same Redis and PostgreSQL.
<!-- sdlc:auto:end adr -->