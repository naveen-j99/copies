<!-- sdlc:auto:start adr -->
# ADR-0004: Use AWS for Cloud

Status: Accepted  
Date: 2026-12-22

## Context and Problem Statement

Which Cloud technology does the project use? Decided in architecture v1.

## Considered Options

- AWS
- Fly.io
- Render

## Decision Outcome

Chosen option: AWS, because AWS hosts the always-on API, worker, Redis and PostgreSQL so reminders fire and tasks are reachable from any mobile browser, with free/low tiers keeping this free, no-payments product cheap.

## Consequences

More setup than a single PaaS, but matches the approved stack and gives managed RDS/ElastiCache.
<!-- sdlc:auto:end adr -->