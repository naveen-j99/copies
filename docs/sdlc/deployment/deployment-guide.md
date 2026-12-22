# Deployment Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start how-it-deploys -->
Pushes to `main` run `.github/workflows/deploy.yml`, which builds the API image (if there is a backend) and deploys the SPA to AWS Amplify. Commits touching only `docs/sdlc/**` don't deploy. Deployments can also be started from the platform's Deployment tab.
<!-- sdlc:auto:end how-it-deploys -->

<!-- sdlc:auto:start environments -->
| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| spa-host | React 19 SPA (static) on S3 + CloudFront | Static assets, its own origin | CDN edge cache | dev |
| api-service | FastAPI 0.115 on ECS Fargate | Python 3.12 / Uvicorn, separate origin from the SPA | 1 task (single-user), can scale horizontally | dev |
| worker-service | arq reminder worker on ECS Fargate | Python 3.12 | 1 task | dev |
| redis | Redis queue (redis:7-alpine) on ElastiCache / container | Redis 7 | single node | dev |
| postgres | PostgreSQL 16 on RDS | PostgreSQL 16, encrypted at rest | single instance (db.t-class), free/low tier | dev |
<!-- sdlc:auto:end environments -->

<!-- sdlc:auto:start live -->
_Not deployed yet._
<!-- sdlc:auto:end live -->

<!-- sdlc:auto:start topology -->
```mermaid
graph LR
  n_spa_host["spa-host<br/>React 19 SPA (static) on S3 + CloudFront"]
  n_api_service["api-service<br/>FastAPI 0.115 on ECS Fargate"]
  n_worker_service["worker-service<br/>arq reminder worker on ECS Fargate"]
  n_redis["redis<br/>Redis queue (redis:7-alpine) on ElastiCache / container"]
  n_postgres["postgres<br/>PostgreSQL 16 on RDS"]
  n_spa_host -->|"HTTPS (Bearer token)"| n_api_service
  n_api_service -->|"TLS/PostgreSQL"| n_postgres
  n_api_service -->|"TLS/Redis"| n_redis
  n_worker_service -->|"TLS/Redis"| n_redis
  n_worker_service -->|"TLS/PostgreSQL"| n_postgres
```
<!-- sdlc:auto:end topology -->
