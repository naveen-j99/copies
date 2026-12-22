<!-- sdlc:auto:start adr -->
# ADR-0001: Use React 19 for Frontend

Status: Accepted  
Date: 2026-12-22

## Context and Problem Statement

Which Frontend technology does the project use? Decided in architecture v1.

## Considered Options

- React 19
- Vue
- Svelte

## Decision Outcome

Chosen option: React 19, because React 19 drives the responsive single-page dashboard with live task lists, due-date pickers and in-app reminder badges that update as tasks complete. It is the platform standard and reads the API origin from VITE_API_BASE_URL.

## Consequences

A SPA needs client-side route guarding and token storage; the dashboard route checks the session via /auth/me before rendering tasks.
<!-- sdlc:auto:end adr -->