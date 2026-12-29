#!/usr/bin/env bash
# Deploy the temporary full-stack application onto Kubernetes.
# Exercises Argo Rollouts blue/green + pre_cutover_migrate, Celery Worker/Beat,
# split Valkey, a Next.js Web UI, and PostgreSQL.
# Tear down completely with: just app-destroy --yes

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"

KUBECONFIG_PATH="${KUBECONFIG:?KUBECONFIG must be set}"
K8S_SERVER="${K8S_SERVER:?K8S_SERVER must be set}"
PVE2_HOST="${PVE2_HOST:?PVE2_HOST must be set}"
DATA_LXC_ID="${DATA_LXC_ID:?DATA_LXC_ID must be set}"
POSTGRES_HOST="${POSTGRES_HOST:?POSTGRES_HOST must be set}"
PUBLIC_BASE_URL="${PUBLIC_BASE_URL:?PUBLIC_BASE_URL must be set}"
APP_REPO_URL="${APP_REPO_URL:?APP_REPO_URL must be set}"
WEB_IMAGE_TAG="${WEB_IMAGE_TAG:-055c983}"
API_IMAGE="ghcr.io/krr0ption/app-api:055c983a1dc24061e98036d130d22b5d9ca07ba6"

SEED_MODE="demo"
SOURCE_DIR=""
SKIP_WEB_BUILD=false

usage() {
  cat <<'EOF'
Usage: deploy.sh [OPTIONS]

Options:
  --seed MODE        Seed command after migration: demo | acibadem | none (default: demo)
  --source-dir DIR   Existing local checkout of Krr0ptioN/app (skips git clone)
  --skip-web-build   Skip building/pushing app-web image (assumes already in registry)
  -h, --help         Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --seed)
      SEED_MODE="${2:?--seed requires a value}"
      shift 2
      ;;
    --source-dir)
      SOURCE_DIR="${2:?--source-dir requires a value}"
      shift 2
      ;;
    --skip-web-build)
      SKIP_WEB_BUILD=true
      shift 1
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "ERROR: Unknown argument: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

case "${SEED_MODE}" in
  demo|acibadem|none) ;;
  *)
    echo "ERROR: --seed must be one of: demo, acibadem, none" >&2
    exit 2
    ;;
esac

kctl() {
  kubectl --kubeconfig="${KUBECONFIG_PATH}" --server="${K8S_SERVER}" "$@"
}

data_exec() {
  ssh -o BatchMode=yes -o ConnectTimeout=10 "${PVE2_HOST}" \
    "pct exec ${DATA_LXC_ID} -- /run/current-system/sw/bin/bash -lc $(printf '%q' "export PATH=/run/current-system/sw/bin:\$PATH; $1")"
}

PF_PID=""
TMP_CLONE_DIR=""
cleanup() {
  if [[ -n "${PF_PID}" ]]; then
    kill "${PF_PID}" >/dev/null 2>&1 || true
    wait "${PF_PID}" 2>/dev/null || true
  fi
  if [[ -n "${TMP_CLONE_DIR}" && -d "${TMP_CLONE_DIR}" ]]; then
    rm -rf "${TMP_CLONE_DIR}"
  fi
}
trap cleanup EXIT

echo "==> [1/8] Preflight checks"
for cmd in kubectl ssh openssl; do
  command -v "${cmd}" >/dev/null 2>&1 || { echo "ERROR: missing ${cmd}" >&2; exit 1; }
done
if [[ "${SKIP_WEB_BUILD}" == "false" ]]; then
  command -v docker >/dev/null 2>&1 || { echo "ERROR: missing docker" >&2; exit 1; }
fi
kctl get nodes >/dev/null
data_exec "su - postgres -s /run/current-system/sw/bin/sh -c 'psql -c \"SELECT 1\"' >/dev/null"
echo "    Kubernetes cluster and PostgreSQL host reachable."

echo "==> [2/8] Provisioning PostgreSQL 17 role/DB and NFS backup directory"
PG_PASS=""
if kctl -n app get secret app-runtime >/dev/null 2>&1; then
  PG_PASS="$(kctl -n app get secret app-runtime -o jsonpath='{.data.POSTGRES_PASSWORD}' | base64 -d)"
fi
if [[ -z "${PG_PASS}" ]]; then
  PG_PASS="$(openssl rand -hex 24)"
fi

DJANGO_SECRET=""
if kctl -n app get secret app-secrets >/dev/null 2>&1; then
  DJANGO_SECRET="$(kctl -n app get secret app-secrets -o jsonpath='{.data.DJANGO_SECRET_KEY}' 2>/dev/null | base64 -d || true)"
fi
if [[ -z "${DJANGO_SECRET}" ]]; then
  DJANGO_SECRET="$(openssl rand -hex 32)"
fi

data_exec "
  mkdir -p /srv/nfs/datasets/app-backups
  chmod 1777 /srv/nfs/datasets/app-backups
  if su - postgres -s /run/current-system/sw/bin/sh -c \"psql -tAc \\\"SELECT 1 FROM pg_roles WHERE rolname='app'\\\"\" | grep -q 1; then
    su - postgres -s /run/current-system/sw/bin/sh -c \"psql -v ON_ERROR_STOP=1 -c \\\"ALTER ROLE app WITH LOGIN PASSWORD '${PG_PASS}';\\\"\" >/dev/null
  else
    su - postgres -s /run/current-system/sw/bin/sh -c \"psql -v ON_ERROR_STOP=1 -c \\\"CREATE ROLE app LOGIN PASSWORD '${PG_PASS}';\\\"\" >/dev/null
  fi
  if ! su - postgres -s /run/current-system/sw/bin/sh -c \"psql -tAc \\\"SELECT 1 FROM pg_database WHERE datname='app'\\\"\" | grep -q 1; then
    su - postgres -s /run/current-system/sw/bin/sh -c \"createdb -O app app\"
  fi
"
echo "    PG17 role/db 'app' and /srv/nfs/datasets/app-backups ready."

echo "==> [3/8] Creating/updating secret/app-runtime in ns: app"
kctl create namespace app --dry-run=client -o yaml | kctl apply -f - >/dev/null
kctl -n app create secret generic app-runtime \
  --from-literal="DJANGO_SECRET_KEY=${DJANGO_SECRET}" \
  --from-literal="POSTGRES_DB=app" \
  --from-literal="POSTGRES_USER=app" \
  --from-literal="POSTGRES_PASSWORD=${PG_PASS}" \
  --from-literal="POSTGRES_HOST=${POSTGRES_HOST}" \
  --from-literal="POSTGRES_PORT=5432" \
  --from-literal="DATABASE_URL=postgresql://app:${PG_PASS}@${POSTGRES_HOST}:5432/app" \
  --from-literal="CELERY_BROKER_URL=redis://valkey-broker.app.svc.cluster.local:6379/0" \
  --from-literal="CELERY_RESULT_BACKEND=redis://valkey-broker.app.svc.cluster.local:6379/1" \
  --from-literal="CELERY_BROKER_KEY_PREFIX=app:broker:" \
  --from-literal="CELERY_RESULT_KEY_PREFIX=app:result:" \
  --from-literal="DJANGO_CACHE_URL=redis://valkey-cache.app.svc.cluster.local:6379/0" \
  --from-literal="OTEL_ENABLED=false" \
  --from-literal="PYROSCOPE_ENABLED=false" \
  --dry-run=client -o yaml | kctl apply -f - >/dev/null

echo "==> [4/8] Installing Argo Rollouts controller + CRDs (ns: argo-rollouts)"
kctl apply -k "${REPO_ROOT}/cluster/kubernetes/platform/argo-rollouts"
kctl -n argo-rollouts rollout status deployment/argo-rollouts --timeout=180s

echo "==> [5/8] Deploying temporary in-namespace registry & building/pushing app-web"
kctl -n app apply -f "${REPO_ROOT}/cluster/kubernetes/compute/apps/app/prod/registry.yaml"
kctl -n app rollout status deployment/app-registry --timeout=120s

if [[ "${SKIP_WEB_BUILD}" == "false" ]]; then
  if [[ -z "${SOURCE_DIR}" ]]; then
    TMP_CLONE_DIR="$(mktemp -d)"
    echo "    Cloning ${APP_REPO_URL} (shallow)..."
    git clone --depth 1 "${APP_REPO_URL}" "${TMP_CLONE_DIR}" >/dev/null 2>&1
    SOURCE_DIR="${TMP_CLONE_DIR}"
  fi

  echo "    Building localhost:30500/app-web:${WEB_IMAGE_TAG}..."
  docker build \
    --network=host \
    -f "${REPO_ROOT}/cluster/kubernetes/compute/apps/app/web/Dockerfile.web" \
    --build-arg "API_UPSTREAM=http://app-api.app.svc.cluster.local:80" \
    -t "localhost:30500/app-web:${WEB_IMAGE_TAG}" \
    "${SOURCE_DIR}"

  echo "    Pushing web image via port-forward to app-registry (zero Talos config edits)..."
  kctl -n app port-forward svc/app-registry 30500:5000 >/tmp/app-registry-pf.log 2>&1 &
  PF_PID=$!
  for _ in $(seq 1 20); do
    if curl -sf http://127.0.0.1:30500/v2/ >/dev/null 2>&1; then
      break
    fi
    sleep 1
  done
  docker push "localhost:30500/app-web:${WEB_IMAGE_TAG}"
  kill "${PF_PID}" >/dev/null 2>&1 || true
  wait "${PF_PID}" 2>/dev/null || true
  PF_PID=""
fi

echo "==> [6/8] Applying App full-stack manifests (Argo Rollout, Celery, Valkey, Web)"
kctl apply -k "${REPO_ROOT}/cluster/kubernetes/compute/apps/app/prod"

echo "    Waiting for Valkey broker & cache..."
kctl -n app rollout status deployment/valkey-broker --timeout=120s
kctl -n app rollout status deployment/valkey-cache --timeout=120s

echo "    Waiting for app-api Rollout to become Healthy..."
for _ in $(seq 1 60); do
  PHASE="$(kctl -n app get rollout app-api -o jsonpath='{.status.phase}' 2>/dev/null || true)"
  READY="$(kctl -n app get rollout app-api -o jsonpath='{.status.readyReplicas}' 2>/dev/null || echo 0)"
  if [[ "${PHASE}" == "Healthy" && "${READY:-0}" -ge 1 ]]; then
    echo "    Rollout app-api is Healthy (${READY} ready replicas)."
    break
  fi
  sleep 5
done

echo "==> [7/8] Running initial pre_cutover_migrate Job (backup + advisory lock + migrate + health)"
kctl -n app delete job app-initial-migrate --ignore-not-found=true >/dev/null
cat <<EOF | kctl apply -f -
apiVersion: batch/v1
kind: Job
metadata:
  name: app-initial-migrate
  namespace: app
  labels:
    app.kubernetes.io/name: app-api-migration
    app.kubernetes.io/part-of: app
spec:
  backoffLimit: 0
  activeDeadlineSeconds: 600
  template:
    metadata:
      labels:
        app.kubernetes.io/name: app-api-migration
        app.kubernetes.io/part-of: app
    spec:
      serviceAccountName: app-api
      automountServiceAccountToken: false
      priorityClassName: tier-1-apps
      restartPolicy: Never
      securityContext:
        runAsNonRoot: true
        runAsUser: 65534
        runAsGroup: 65534
        seccompProfile:
          type: RuntimeDefault
      containers:
        - name: migration
          image: ${API_IMAGE}
          imagePullPolicy: IfNotPresent
          command: ["sh", "-eu", "-c"]
          args:
            - |
              /opt/backup/backup-db.sh --prefix initial-055c983
              python manage.py safe_migrate --lock-timeout 5s --statement-timeout 15min
              python manage.py check --database default
              python -c 'import urllib.request; r = urllib.request.urlopen("http://app-api-preview.app.svc.cluster.local/api/health/status", timeout=10); assert r.status == 200, r.status'
              echo "CUTOVER_ALLOWED=true deployment=initial-055c983"
          env:
            - name: DJANGO_DEBUG
              value: "false"
            - name: BACKUP_OUTPUT_DIR
              value: /var/backups
            - name: MEDIA_ROOT
              value: /tmp/media
          envFrom:
            - secretRef:
                name: app-runtime
          securityContext:
            allowPrivilegeEscalation: false
            capabilities:
              drop: ["ALL"]
            readOnlyRootFilesystem: true
          volumeMounts:
            - name: backup-store
              mountPath: /var/backups
            - name: backup-script
              mountPath: /opt/backup
              readOnly: true
            - name: tmp
              mountPath: /tmp
      volumes:
        - name: backup-store
          persistentVolumeClaim:
            claimName: app-db-backups
        - name: backup-script
          configMap:
            name: app-backup-script
            defaultMode: 0555
        - name: tmp
          emptyDir: {}
EOF

kctl -n app wait --for=condition=complete job/app-initial-migrate --timeout=300s
echo "    Initial migration output:"
kctl -n app logs job/app-initial-migrate | tail -n 15
kctl -n app delete job app-initial-migrate >/dev/null

echo "    Waiting for Celery worker, beat, and Next.js web..."
kctl -n app rollout status deployment/app-worker --timeout=180s
kctl -n app rollout status deployment/app-beat --timeout=180s
kctl -n app rollout status deployment/app-web --timeout=180s

if [[ "${SEED_MODE}" != "none" ]]; then
  SEED_CMD="seed_${SEED_MODE}"
  DEMO_SEED_PASSWORD="${DEMO_SEED_PASSWORD:?DEMO_SEED_PASSWORD must be set when seeding}"
  echo "==> [8/8] Seeding database via manage.py ${SEED_CMD}"
  kctl -n app delete job app-seed --ignore-not-found=true >/dev/null
  cat <<EOF | kctl apply -f -
apiVersion: batch/v1
kind: Job
metadata:
  name: app-seed
  namespace: app
  labels:
    app.kubernetes.io/name: app-seed
    app.kubernetes.io/part-of: app
spec:
  backoffLimit: 0
  activeDeadlineSeconds: 600
  template:
    metadata:
      labels:
        app.kubernetes.io/name: app-seed
        app.kubernetes.io/part-of: app
    spec:
      serviceAccountName: app-api
      automountServiceAccountToken: false
      priorityClassName: tier-1-apps
      restartPolicy: Never
      securityContext:
        runAsNonRoot: true
        runAsUser: 65534
        runAsGroup: 65534
        seccompProfile:
          type: RuntimeDefault
      containers:
        - name: seed
          image: ${API_IMAGE}
          imagePullPolicy: IfNotPresent
          command: ["sh", "-eu", "-c"]
          args:
            - |
              python3 -c '
              import os, socket, threading
              target = (os.environ["REMOTE_PG_HOST"], int(os.environ.get("POSTGRES_PORT", "5432")))
              srv = socket.socket()
              srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
              srv.bind(("127.0.0.1", 5432))
              srv.listen(32)
              def pipe(a, b):
                  try:
                      while data := a.recv(65536):
                          b.sendall(data)
                  except OSError:
                      pass
                  finally:
                      try: b.shutdown(socket.SHUT_WR)
                      except OSError: pass
              while True:
                  c, _ = srv.accept()
                  s = socket.create_connection(target)
                  threading.Thread(target=pipe, args=(c, s), daemon=True).start()
                  threading.Thread(target=pipe, args=(s, c), daemon=True).start()
              ' &
              FWD_PID=\$!
              trap 'kill \$FWD_PID 2>/dev/null || true' EXIT
              sleep 1
              export DATABASE_URL="postgresql://\${POSTGRES_USER}:\${POSTGRES_PASSWORD}@127.0.0.1:\${POSTGRES_PORT}/\${POSTGRES_DB}"
              export POSTGRES_HOST=127.0.0.1
              if [ "${SEED_CMD}" = "seed_acibadem" ]; then
                python manage.py seed_acibadem --credentials-file /tmp/seeded_credentials.json
              else
                python manage.py seed_demo --password "${DEMO_SEED_PASSWORD}"
              fi
          env:
            - name: DJANGO_DEBUG
              value: "true"
            - name: REMOTE_PG_HOST
              value: "${POSTGRES_HOST}"
            - name: MEDIA_ROOT
              value: /tmp/media
            - name: HOME
              value: /tmp
          envFrom:
            - secretRef:
                name: app-runtime
          securityContext:
            allowPrivilegeEscalation: false
            capabilities:
              drop: ["ALL"]
            readOnlyRootFilesystem: true
          volumeMounts:
            - name: tmp
              mountPath: /tmp
      volumes:
        - name: tmp
          emptyDir: {}
EOF
  kctl -n app wait --for=condition=complete job/app-seed --timeout=300s
  kctl -n app logs job/app-seed | tail -n 20
  kctl -n app delete job app-seed >/dev/null
else
  echo "==> [8/8] Skipping database seed (--seed none)"
fi

echo ""
echo "================================================================="
echo "App deployed successfully!"
echo "  Web UI:  ${PUBLIC_BASE_URL}/"
echo "  API:     ${PUBLIC_BASE_URL}/api/health/status"
echo "  Destroy: just app-destroy --yes"
echo "================================================================="
