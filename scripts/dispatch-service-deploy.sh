#!/usr/bin/env bash
# -----------------------------------------------------------------------------
# dispatch-service-deploy.sh
#
# Dispatches the central service deploy workflow in the infra repository and
# waits for its run to finish.
#
# Usage:
#   scripts/dispatch-service-deploy.sh
#
# Environment:
#   GH_TOKEN         Token with Actions read and write access to
#                    antoinezanardi/goat-it-infra (required).
#   ENVIRONMENT      Target environment: preproduction or production (required).
#   SERVICE          Service to deploy: web-game (required).
#   TAG              Image tag to deploy (required).
#   CORRELATION_ID   Correlation ID used to find the dispatched run (required).
#
# Outputs:
#   broker_run_id    Database ID of the dispatched broker run.
#   broker_run_url   URL of the dispatched broker run.
#
# Exit codes: 1 when a variable is missing, the run is not found or the run
# fails.
# -----------------------------------------------------------------------------

set -euo pipefail
IFS=$'\n\t'

readonly max_attempts=36
readonly retry_delay_in_seconds=5
readonly infra_repository="antoinezanardi/goat-it-infra"
readonly infra_workflow="deploy-service.yml"

if [[ -z "${GH_TOKEN:-}" ]]; then
  echo "::error::GH_TOKEN is empty. Configure the INFRA_DEPLOY_TOKEN secret with Actions read and write access to ${infra_repository}." >&2
  exit 1
fi

for variable in ENVIRONMENT SERVICE TAG CORRELATION_ID; do
  if [[ -z "${!variable:-}" ]]; then
    echo "::error::${variable} is required to dispatch the infra service deploy." >&2
    exit 1
  fi
done

gh workflow run "$infra_workflow" \
  --repo "$infra_repository" \
  --ref main \
  -f environment="$ENVIRONMENT" \
  -f service="$SERVICE" \
  -f tag="$TAG" \
  -f correlation_id="$CORRELATION_ID"

run_id=""
for (( attempt = 1; attempt <= max_attempts; attempt++ )); do
  if ! run_id=$(gh run list \
    --repo "$infra_repository" \
    --workflow "$infra_workflow" \
    --event workflow_dispatch \
    --limit 30 \
    --json databaseId,displayTitle \
    --jq ".[] | select(.displayTitle | contains(\"$CORRELATION_ID\")) | .databaseId"); then
    run_id=""
    echo "::warning::Could not list the infra broker runs (attempt ${attempt}/${max_attempts})." >&2
  fi

  if [[ -n "$run_id" ]]; then
    break
  fi

  if (( attempt < max_attempts )); then
    echo "Waiting for the infra broker run to appear (attempt ${attempt}/${max_attempts})..."
    sleep "$retry_delay_in_seconds"
  fi
done

if [[ -z "$run_id" ]]; then
  echo "::error::Could not find the infra broker run for correlation ID ${CORRELATION_ID}." >&2
  exit 1
fi

if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  {
    echo "broker_run_id=${run_id}"
    echo "broker_run_url=${GITHUB_SERVER_URL:-https://github.com}/${infra_repository}/actions/runs/${run_id}"
  } >> "$GITHUB_OUTPUT"
fi

gh run watch "$run_id" --repo "$infra_repository" --exit-status --interval "$retry_delay_in_seconds"
