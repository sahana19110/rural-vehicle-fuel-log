#!/bin/sh
set -e

# ==============================================================================
# SIH 2026 Level 2 - Change 1: Environment Variable Injection at Startup
# Extracts PANCHAYAT_NAME & APP_ENV from environment variables and generates
# env-config.js before launching web server (Nginx).
# ==============================================================================

# Default values if environment variables are not supplied
PANCHAYAT_NAME="${PANCHAYAT_NAME:-Ramanathapuram Panchayat Union}"
APP_ENV="${APP_ENV:-production}"
STARTUP_TIME="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"

# Target web root path in Nginx container
TARGET_DIR="/usr/share/nginx/html"
if [ ! -d "$TARGET_DIR" ]; then
  TARGET_DIR="."
fi

# Write window.ENV_CONFIG object to env-config.js
cat <<EOF > "${TARGET_DIR}/env-config.js"
/**
 * SIH 2026 Level 2 - Change 1: Startup Environment Variable Config
 * Generated dynamically by docker-entrypoint.sh at container boot.
 */
window.ENV_CONFIG = {
  PANCHAYAT_NAME: "${PANCHAYAT_NAME}",
  APP_ENV: "${APP_ENV}",
  CONTAINER_START_TIME: "${STARTUP_TIME}"
};
console.log("[LEVEL 2 - CHANGE 1] Environment Variable loaded at startup: PANCHAYAT_NAME = '${PANCHAYAT_NAME}'");
EOF

echo "[ENTRYPOINT] Successfully injected PANCHAYAT_NAME='${PANCHAYAT_NAME}' into env-config.js at startup."

# Execute main command (e.g. nginx)
exec "$@"
