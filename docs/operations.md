# Operations

Operational contract for health checking, deployment, post-deploy verification, and shutdown of the Goat It Web Game container.
Architecture and file placement are owned by [Architecture](architecture.md); request hardening and error-tracking data collection are owned by [Security](security.md).

## Health endpoints

Both endpoints are public, unauthenticated, and answer `GET` and `HEAD` at the site root. `HEAD` returns the same status and application headers as `GET`, with no body and no `Content-Length` header, so HEAD-based uptime monitors and load balancers see the same result as `GET`. Neither passes through the rate limiter, which only guards `/api/goat-it-api/**`.

| Endpoint | Meaning | Success | Failure |
| --- | --- | --- | --- |
| `/healthz` | Liveness: the Nitro web process is up and serving. It never calls the Goat It API. | `200` with `{ "status": "ok" }` | — |
| `/readyz` | Readiness: the web process is up **and** the Goat It API health endpoint answers. | `200` with `{ "status": "ready" }` | `503` with `{ "status": "not_ready" }` |

Both responses send `Cache-Control: no-store`. Clients, browsers, and intermediaries must not cache them.

### Readiness contract

`/readyz` calls the configured Goat It API base URL (`NUXT_GOAT_IT_API_BASE_URL`) at its `/health` path:

- The probe is a single `GET` with a 3-second timeout and no retry, and it does not send the game key.
- Any non-200 status, connection failure, or timeout produces the same `503` body. Upstream status, URL, headers, body, and exception text are never returned.
- The result, success or failure, is cached in-process for 5 seconds. Concurrent cache misses share a single in-flight probe, so a burst of requests cannot fan out to the upstream.
- Each server process owns its cache, so a state transition can take up to 5 seconds to appear in readiness.
- An unexpected local failure (for example an invalid runtime configuration) propagates instead of being reported as ready or not ready.

Use `/readyz` for dependency monitoring and `/healthz` for process liveness. Never point a container liveness probe at `/readyz`: an upstream outage would then restart a healthy web process.

## Container health check

The `Dockerfile` production stage probes `http://localhost:3002/healthz` with a real `GET` every 20 seconds, with a 5-second timeout and 3 retries. The container reports unhealthy only when the web process stops answering.

## Graceful shutdown

Nitro handles `SIGTERM` and `SIGINT` itself and keeps its 30-second default shutdown timeout. The application registers no custom close hook because it owns no long-lived database, queue, or socket resource.

**External deployment requirement:** the container runtime must allow about 35 seconds between `SIGTERM` and `SIGKILL`, so Nitro's 30-second budget is never cut short. Docker on Linux defaults to a 10-second stop grace, so the Compose/runtime configuration supplied outside this repository must raise it (for example `stop_grace_period: 35s` in Compose, or `docker stop --time 35`). This is not a Dockerfile instruction: `HEALTHCHECK` and `STOPSIGNAL` do not set the stop grace period.

## Deployment

Both environments deploy through the central service-deployment broker in `antoinezanardi/goat-it-infra` instead of opening an SSH session from this repository.

| Trigger | Workflow | Broker environment | Broker service | Broker tag |
| --- | --- | --- | --- | --- |
| Push to `develop` | `deploy-to-staging.yml` | `preproduction` | `web-game` | `develop` |
| Release created | `deploy-to-production.yml` | `production` | `web-game` | the release tag |

The deploy job runs `scripts/dispatch-service-deploy.sh`. The helper dispatches `deploy-service.yml` on `main` in the infra repository with `environment`, `service`, `tag` and `correlation_id`, then waits for that run:

- it fails before dispatching when `GH_TOKEN` is empty, so a missing token is a configuration error and never a silent skip;
- every value reaches the script through `env:`; no workflow expression is interpolated into a shell body;
- the correlation ID is `<repository>-<run_id>-<run_attempt>`, which the broker appends to its run title; the helper retries the lookup 36 times, 5 seconds apart, writes the found run as the `broker_run_id` / `broker_run_url` step outputs, then runs `gh run watch <run> --exit-status`, so a failed broker run fails this repository's deploy job;
- the deploy job timeout is 30 minutes so it can outlast the broker run and its 600-second deploy-lock wait; the public health check below still runs after it.

If the broker run cannot be found, the dispatch was still accepted and the deployment outcome is unknown; inspect the broker run before retrying or rolling back.

The deploy job mints a one-hour `goat-it-shepherd` installation token scoped to `antoinezanardi/goat-it-infra` with **Actions: write**; it passes the token to `scripts/dispatch-service-deploy.sh` as `GH_TOKEN` and also uses it to download the broker's `deploy-summary` artifact. The broker records each deployment in the infra repository's run history and in `/home/debian/goat-it-state/deploy-history.log` on the VPS. The token is minted per job and revoked at job end.

`GOAT_IT_SHEPHERD_APP_ID` and `GOAT_IT_SHEPHERD_PRIVATE_KEY` are the `goat-it-shepherd` GitHub App credentials. Each deploy job mints a one-hour installation token from them, scoped to `goat-it-web-game`: staging requests only `contents: read` and `deployments: write`, because preproduction returns before any pull request or issue operation, while production also requests `pull-requests: write` and `issues: write` for the release comment and the incident. The deploy token cannot dispatch the broker, is minted with `continue-on-error: true`, is bound to the reporting steps and is revoked at job end. The release flow uses two credentials: the `develop` → `main` release pull request is created and updated by `upsert-pr-release.yml` with the workflow `GITHUB_TOKEN`; the Shepherd App token tags and publishes the GitHub release, opens the release-commit pull request into `develop` from `prepare-release`, and opens the `main` → `develop` sync pull request from `release-creation`, merged with a merge commit so the release tag stays reachable from `develop`. `main` only tags and publishes the release; the version and changelog commit is prepared on `develop` by `prepare-release`. Before publishing, the release job recomputes the version with a dry run and fails if the committed `package.json` version or `CHANGELOG.md` section does not match; rerun `prepare-release` and merge the release commit in that case.

### Deployment visibility

Both deploy workflows mirror the broker outcome into GitHub Deployment records through the composite `report-deployment` action and `scripts/report-deployment.sh`. Visibility is **best effort**: every reporting step runs with `continue-on-error: true`, the job outcome is decided by the broker run and the public health check, and a failed visibility call only adds a `::warning::` annotation.

- **Environment names.** `Live Staging` (preproduction) and `Live Production` (production) are GitHub Deployment record environments with no protection rules. They are distinct from the Actions environments used by the image build, and no job declares them.
- **Environment URL.** The record links the public site from `PREPRODUCTION_SITE_URL` and `PRODUCTION_SITE_URL`, the same variables the health check uses.
- **Summary download.** The job downloads the broker's `deploy-summary` artifact with the same `goat-it-shepherd` token after the health check, including when the broker or health step failed, and passes it to the finish step. A download failure is a `::warning::`, never a failed step. The finish step validates the file with `jq -e .`; an invalid file is a warning and is ignored. When the artifact is missing or invalid, the result falls back to the broker and health step outcomes while the deployed tag, digest, health and audit line stay `unknown`.
- **Deployment records.** The start step creates the deployment, then `queued` and `in_progress` statuses. The record `ref` is `github.sha` (the built commit) on preproduction and the release tag on production; the tag and description stay `web-game develop` or `web-game v<tag>`. Production records set `production_environment: true`, preproduction records `false`. The finish step creates the final `success` (broker summary success and health check passed) or `failure` status with the digest and broker readiness result from the summary, and the deployment `log_url` points at the broker run.
- **Deployment ID handoff.** The start step exposes the record ID as the `deployment_id` action output, and the finish step receives it through its `deployment-id` input. The ID is also appended to `GITHUB_ENV` as `SHEPHERD_DEPLOYMENT_ID` as a fallback. When both are empty, the finish step recovers the start record by listing the deployments of the target environment and matching the `correlation_id` payload without a `recovered_from`, so the original start record receives the final status instead of a duplicate. When no record matches, it warns and creates one. A failed `GITHUB_ENV` append therefore no longer leaves the start record `in_progress`.
- **Release comment (production).** The finish step finds the merged pull request titled exactly `Release v<tag>` on `main` and creates or updates the single comment carrying the `<!-- goat-it-shepherd:deployment -->` marker with the requested and deployed tag, digest, health, migrations, result, broker run link, last audit line and incident link. When no release pull request is found, it logs a warning and skips the comment.
- **Compact rollback status.** A rollback keeps the attempted deployment status short: `failure`, with the rollback result and recovered tag (`web-game <tag>: failure, rollback=success -> <recovered tag>`). The failed ref and failed digest live in the release comment and the incident, not in the 140-character status. The recovered tag gets its own `success` record carrying the recovered digest and the broker run URL.
- **Production incident.** On a production failure, the finish step opens or updates the single open issue whose body carries the `<!-- goat-it-shepherd:incident service=web-game environment=production -->` marker, titled `Production deploy incident — web-game`, with the failed and recovered tag and digest, health, broker run, audit line, release pull request link and timestamp. The `incident` label is applied only when the issue is created, and only if the label exists; an existing incident is updated without changing its labels. It never creates or labels issues beyond that and never closes an incident: close it manually once the incident is resolved.
- **Step summary.** The finish step appends a `Deploy summary` field/value table to the Summary tab of the application run, for staging and production alike, after the production comment and incident. It lists the environment, service, requested and deployed tag, effective digest (the failed digest on a rollback), health, migrations, result, rollback and failed/recovered digest rows, broker run, last audit line, the repository Deployments page and, on production, the release pull request and incident links when they exist. It is informational and best effort: an empty `GITHUB_STEP_SUMMARY` is a no-op and a write failure only logs a warning. Failed reporting steps stay visible as `::warning::` annotations because every visibility step is `continue-on-error: true`.
- **Staging is silent.** Preproduction deploys never comment on a pull request and never open an incident.

The `Docker Image Production` Actions environment displays the Docker Hub page of the release tag, computed from `vars.DOCKER_REGISTRY_IMAGE` and the release tag (`https://hub.docker.com/repository/docker/<registry-image>/tags/<release-tag>/`); it no longer uses the static `DOCKER_HUB_PRODUCTION_IMAGE_URL`, which targets `latest`. `Docker Image Staging` keeps `DOCKER_HUB_STAGING_IMAGE_URL`. The public site URL belongs to the `Live Staging` / `Live Production` deployment records instead.

### Legacy SSH deployment (retired)

The previous staging and production workflows called the local `deploy` composite action, which connected to the VPS over SSH and ran an update script whose path came from a repository secret. That path is retired: no workflow references the SSH action or a VPS credential anymore. `.github/actions/deploy/` stays in the repository, unused, so the previous workflow revision remains available for rollback.

After this change merges, the following repository secrets no longer feed any workflow and can be deleted:

- `PREPRODUCTION_SERVER_SSH_PRIVATE_KEY`, `PREPRODUCTION_SERVER_SSH_USER`, `PREPRODUCTION_SERVER_SSH_ADDRESS`, `PREPRODUCTION_SERVER_KNOWN_HOSTS`, `PREPRODUCTION_UPDATE_SCRIPT_FULL_PATH`;
- `PRODUCTION_SERVER_SSH_PRIVATE_KEY`, `PRODUCTION_SERVER_SSH_USER`, `PRODUCTION_SERVER_SSH_ADDRESS`, `PRODUCTION_SERVER_KNOWN_HOSTS`, `PRODUCTION_UPDATE_SCRIPT_FULL_PATH`.

Only `antoinezanardi/goat-it-infra` keeps VPS SSH keys after that cleanup.

### Rollback

The broker deploys any image tag that exists in the registry, so rolling back does not require this repository to change:

- production: dispatch `deploy-service.yml` with `environment=production`, `service=web-game` and the previous release tag (for example `v1.11.0`);
- preproduction: `develop` is a mutable tag, so a preproduction rollback is a forward fix; merge the fix, let the staging workflow rebuild the image, and deploy it through the broker again.

Run the dispatch by hand with `gh workflow run deploy-service.yml --repo antoinezanardi/goat-it-infra --ref main`, and use a correlation ID that identifies the rollback. The broker run history is the deployment history; the immutable release tags remain the production rollback targets.

## Post-deploy smoke verification

The staging and production workflows run the `health-check` composite action as a separate step after the broker dispatch succeeds. The action executes `scripts/post-deploy-health-check.sh` against `<site-url>/healthz`:

- 5 attempts, 5 seconds apart, with a 3-second request timeout each;
- only HTTP `200` passes; every other status, timeout, or connection error keeps retrying;
- after the last failed attempt the step exits non-zero and fails the deployment job.

Its outcome is also the health result passed to the deployment record, so a failed probe closes the `Live Staging` / `Live Production` deployment as `failure` even when the broker itself succeeded. A skipped probe (the broker step failed or the job was cancelled) does not count as a health success.

The gate proves the deployed web server answers. It does not prove that the Goat It API is ready, does not verify a build SHA, and does not roll back. It uses the existing `PREPRODUCTION_SITE_URL` and `PRODUCTION_SITE_URL` repository variables.

## Error tracking

Sentry captures client and server failures for the production and staging deployments. One Sentry project is used; events are separated by the `production` and `staging` environment labels. Collection, scrubbing, and drop rules are owned by [Security](security.md#error-tracking-sentry).

- The DSN is provided through `NUXT_PUBLIC_SENTRY_DSN`. It is an ingest identifier, not a credential.
- Sentry initializes when `!import.meta.dev`, `public.sentry.disabled` is `false`, the environment label is `production` or `staging`, and the DSN is non-empty. Development never initializes; the `$test` build disables the Sentry module and sets `NUXT_PUBLIC_SENTRY_DISABLED=true`, so automated tests never contact Sentry.
- A deployed production/staging build fails boot when error tracking is enabled (`disabled=false`) but the environment label or the HTTPS Sentry ingest DSN is missing or invalid. The DSN must include a public key and a numeric project id. Setting `NUXT_PUBLIC_SENTRY_DISABLED=true` explicitly disables error tracking.
- The environment label comes from `public.sentry.environment`, resolved from `NUXT_SITE_ENV` at build time for the client and from `NUXT_SITE_ENV` at runtime for the server. Only `production` and `staging` labels exist; `NUXT_PUBLIC_SENTRY_ENVIRONMENT` is not used.
- No release label is configured by the application; release-based regression tracking is not part of the current monitoring contract.
- No Sentry auth token is used. Sentry source-map generation and upload are disabled in the build (`sentry.sourcemaps.disable`), so no source-map artifacts are produced for Sentry; client stack traces can therefore be minified and less readable. Build-time telemetry is also disabled (`sentry.telemetry: false`).

## Structured server logs

Nitro writes newline-delimited JSON to stdout through Pino. No file, worker-thread transport, or remote log sink is configured; collect the container's stdout with the platform's existing logging driver. Safe-field, redaction, and privacy rules are owned by [Security](security.md#structured-server-logs).

- `NUXT_LOGGER_LEVEL` controls the minimum level (`fatal`, `error`, `warn`, `info`, `debug`, `trace`, or `silent`); the default is `info`.
- Upstream API failures and additive schema drift are logged as warnings; unexpected 5xx failures that no specific path already logged are logged as errors.
- A logging failure must never fail the request: Pino writes locally, logger write errors are caught, and the Nitro error hook never throws. A caught logging failure falls back to `console.error`.

Inspect a container's JSON logs with:

```bash
docker logs <container> 2>&1 | jq -R 'fromjson? // empty | select(.level >= 40)'
```

Nitro and consola also emit non-JSON lines (for example the listening banner); the `fromjson?` filter skips them.

## External uptime monitoring

Four UptimeRobot Free HTTP monitors are configured in the provider account. The repository contains no API token, sync script, or automatic provisioning.

| Environment | Monitor   | Method       | URL                                  | Expected result                          | Cadence   |
|-------------|-----------|--------------|--------------------------------------|------------------------------------------|-----------|
| Production  | Liveness  | GET, keyword | `https://goat-it.fr/healthz`         | 2xx and body contains `"status":"ok"`    | 5 minutes |
| Production  | Readiness | GET, keyword | `https://goat-it.fr/readyz`          | 2xx and body contains `"status":"ready"` | 5 minutes |
| Staging     | Liveness  | GET, keyword | `https://staging.goat-it.fr/healthz` | 2xx and body contains `"status":"ok"`    | 5 minutes |
| Staging     | Readiness | GET, keyword | `https://staging.goat-it.fr/readyz`  | 2xx and body contains `"status":"ready"` | 5 minutes |

The monitors use UptimeRobot's free keyword monitor with GET, alert-on-keyword-present semantics, and a five-minute interval. Email and/or mobile push notifications available on the free tier are configured. Monitor names include the environment and probe type so liveness and readiness incidents stay distinct. The free plan supports up to 50 monitors at a five-minute cadence, limits notification channels, and excludes features such as maintenance windows.

## Reliability targets

No numeric SLO is defined. Liveness and readiness have different meanings and different owners. Observed uptime is reviewed after a monitoring baseline exists before availability targets are set.

## Out of scope

Source-map upload, Sentry auth tokens, Sentry release tagging, remote log shipping, general access/request logging, numeric SLOs, automated UptimeRobot provisioning, and migration of browser-only diagnostic console calls to Pino are intentionally not implemented. Automatic rollback remains out of scope.
