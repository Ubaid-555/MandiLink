# MandiLink – Phase 2 DevOps MVP

MandiLink is a starter MVP for the RIXON'26 concept: a Rawalpindi-focused fresh-produce marketplace where retailers can compare supplier prices, review supplier ratings, update demo market prices, and place orders.

> **Important scope note:** The original Phase 1 deliverable was a pitch deck, not a coded application. This repository therefore creates the first working MVP from the concept. Supplier names, ratings, and prices are seeded demonstration data; they are **not live mandi feeds, verified suppliers, real quotations, or real transactions**. The demo price-update form changes the local MVP database.

## Features

- Retailer dashboard with product catalogue and supplier price comparison.
- Supplier locations, sample quality grades, sample ratings, and product/quality filters.
- Demo supplier price update flow.
- Retailer order placement and recent order history.
- `/health` endpoint with the current application version, read from the root `VERSION` file at container startup.
- `/metrics` endpoint exposing Prometheus request count, request latency, order count, and price-update count.
- SQLite persistence for the single-replica course MVP.

## Technology

- Python 3.12, Flask, Gunicorn, SQLite
- Docker multi-stage build; runtime executes as a non-root user
- Docker Compose for local run
- Kubernetes manifests for Deployment, Service, Ingress (optional), ConfigMap, Secret template, and persistent storage
- GitHub Actions for lint, unit tests, Trivy image scan, GHCR publish, and Kubernetes rollout
- Prometheus, Grafana, Loki, Grafana Alloy (Promtail successor), node-exporter, and kube-state-metrics manifests

## Run locally without Docker

```bash
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
python -m pip install -r requirements-dev.txt
PYTHONPATH=src python src/app.py
```

Open <http://localhost:8080>. The database is created automatically at `data/mandilink.db` unless `DB_PATH` is set.

## Run with Docker Compose

```bash
docker compose up --build
```

Open <http://localhost:8080>. Stop with `Ctrl+C`, then `docker compose down`. The named `mandilink-data` volume keeps demo orders and price changes between restarts.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Web dashboard |
| GET | `/health` | Health and app version JSON |
| GET | `/metrics` | Prometheus-format application metrics |
| GET | `/api/products` | Product catalogue |
| GET | `/api/suppliers` | Supplier directory |
| GET | `/api/prices` | Supplier offers; optional `?product_id=1` |
| POST | `/api/prices` | Create/update a supplier offer |
| GET | `/api/stats` | Total order count |
| GET | `/api/orders` | Latest 20 orders |
| POST | `/api/orders` | Place a retailer order |

Example order request:

```bash
curl -X POST http://localhost:8080/api/orders \
  -H "Content-Type: application/json" \
  -d '{"retailer_name":"Demo Fruit Shop","product_id":1,"supplier_id":1,"quantity":5}'
```

Example supplier price update:

```bash
curl -X POST http://localhost:8080/api/prices \
  -H "Content-Type: application/json" \
  -d '{"product_id":1,"supplier_id":1,"price":118,"quality":"A Grade"}'
```

## Run tests and lint

```bash
python -m pip install -r requirements-dev.txt
ruff check src
PYTHONPATH=src python -m unittest discover -s src/tests -v
```

## GitHub repository setup

1. Create a **public** GitHub repository named `mandilink` and push this project.
2. Keep the default branch named `main`.
3. In **Settings → Rules → Rulesets** (or Branches → Branch protection rules), protect `main`: require a pull request before merging, require at least one approval where team size allows, require the `Lint and unit tests` check, and block force pushes/deletion. Direct commits to `main` should be disabled.
4. Team members should create feature branches and merge through reviewed pull requests.
5. Do not commit credentials. The workflow uses the automatic `GITHUB_TOKEN` to publish to GHCR.
6. For deployment, add a GitHub Actions secret named `KUBE_CONFIG` containing the raw kubeconfig for the target cluster. Restrict that kubeconfig to the target namespace if possible.
7. After the first image is published, make the GHCR package public (Package settings → Change visibility) **or** configure an image pull secret in Kubernetes if the package must remain private.

## Kubernetes deployment

This app uses SQLite on a `ReadWriteOnce` PVC, so the course MVP is intentionally configured with **one replica**. Do not scale this SQLite deployment horizontally. A later production version should migrate to PostgreSQL before multiple replicas are used.

Prerequisites: a working Kubernetes cluster, `kubectl`, and access to publish/pull a GHCR image. For local learning, use Minikube or Kind. A public evaluator URL requires a reachable cloud cluster or a properly exposed ingress; a local Minikube URL is not publicly reachable by evaluators.

1. Push the repository to GitHub and let the workflow publish `ghcr.io/<your-github-owner>/mandilink:latest`.
2. Edit `k8s/deployment.yaml` and replace `ghcr.io/REPLACE_OWNER/mandilink:latest` with your actual lowercase GHCR image name.
3. Create the namespace and resources. The Secret is created separately so the real key is not committed:

```bash
kubectl apply -f k8s/namespace.yaml
kubectl -n mandilink create secret generic mandilink-secrets \
  --from-literal=APP_SECRET_KEY="$(python -c 'import secrets; print(secrets.token_urlsafe(48))')"
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/pvc.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl -n mandilink rollout status deployment/mandilink
```

4. For Minikube, run `minikube service mandilink -n mandilink --url` to obtain a local URL. For a public deployment, configure a reachable LoadBalancer/Ingress, DNS, and TLS. `k8s/ingress.yaml` is a template; replace `mandilink.example.com` and install an Ingress controller before applying it.
5. Add the cluster's raw kubeconfig as the GitHub Actions repository/environment secret `KUBE_CONFIG`. A push to `main` then runs lint → tests → image build → Trivy scan → GHCR push → Kubernetes image update and rollout verification.

### Live CI/CD verification for evaluation

1. Open the deployed app and note the `APP VERSION` card (also available from `GET /health`).
2. Edit the root `VERSION` file from `v1.0.0` to `v1.0.1 - Live Change Verified`.
3. Commit and push the change to `main`. GitHub Actions runs lint → unit tests → image build → Trivy scan → GHCR publish → Kubernetes deployment.
4. Once the deployment job succeeds, refresh the production URL. The updated version must appear in the dashboard and in `GET /health` / the `X-App-Version` response header. No manual cluster restart is expected.

## Monitoring stack

The manifests are under `monitoring/`. Grafana Promtail reached end-of-life on March 2, 2026, so this project uses Grafana Alloy, its actively maintained successor, to collect Kubernetes pod stdout/stderr logs and send them to Loki. The collector uses Kubernetes API log streaming. This is a compact educational setup for a small single-node/small cluster; review resource needs and access controls before use beyond the course demo.

Create a separate monitoring namespace and required Grafana password secret:

```bash
kubectl create namespace monitoring
kubectl -n monitoring create secret generic grafana-secrets \
  --from-literal=admin-password='CHANGE-THIS-TO-A-STRONG-PASSWORD'
kubectl apply -f monitoring/prometheus/configmap.yaml
kubectl apply -f monitoring/prometheus/deployment.yaml
kubectl apply -f monitoring/kube-state-metrics.yaml
kubectl apply -f monitoring/node-exporter.yaml
kubectl apply -f monitoring/loki/configmap.yaml
kubectl apply -f monitoring/loki/deployment.yaml
kubectl apply -f monitoring/alloy/rbac.yaml
kubectl apply -f monitoring/alloy/configmap.yaml
kubectl apply -f monitoring/alloy/deployment.yaml
kubectl apply -f monitoring/grafana/datasource.yaml
kubectl apply -f monitoring/grafana/dashboard-provider.yaml
kubectl apply -f monitoring/grafana/dashboard-configmap.yaml
kubectl apply -f monitoring/grafana/deployment.yaml
```

- Grafana NodePort: `30300` (default username `admin`; password is the Secret value).
- Prometheus Service: `prometheus.monitoring.svc.cluster.local:9090` (use `kubectl port-forward -n monitoring svc/prometheus 9090:9090` locally).
- Loki Service: `loki.monitoring.svc.cluster.local:3100`.
- Grafana dashboard: **MandiLink MVP Observability** is provisioned from `monitoring/grafana/dashboard.json`.
- Alert rules: `MandiLinkHighHttp5xxRate` fires when 5xx responses exceed 5% for two minutes; `MandiLinkPodNotReady` monitors pod readiness. Prometheus has a narrowly scoped ClusterRole to proxy kubelet cAdvisor metrics.

To open Grafana locally:

```bash
kubectl -n monitoring port-forward svc/grafana 3000:3000
```

Then visit <http://localhost:3000>. Generate a few dashboard requests and orders to populate application metrics. Node CPU/memory panels require node-exporter; pod CPU/memory panels require cAdvisor access through the Kubernetes API; pod-state metrics require kube-state-metrics. Loki panels require Alloy to have Kubernetes permissions to discover pods and read their logs.

## Submission checklist from the course brief

- [ ] Public GitHub repository with app, Docker, Kubernetes, workflow, and monitoring files.
- [ ] Public live MVP endpoint reachable by the evaluator.
- [ ] Grafana dashboard URL or exported dashboard JSON and screenshots showing metrics and Loki logs.
- [ ] High-resolution DevOps architecture diagram in `docs/architecture.svg`.
- [ ] Unedited 3–5 minute screen recording: MVP use, GitHub code change, workflow execution, live update, and monitoring change.
- [ ] README with local setup, API details, architecture, and team contributions.

## Team contributions

Add the actual names and SAP IDs of all team members, with their work areas, before submission. Current team lead detail from the Phase 1 deck: **Ubaidullah Zubair (SAP ID 51650)**.

## Current limitations / next engineering steps

- Demo supplier and price data only; integrate verified supplier onboarding and actual price submission for field use.
- No authentication/authorization yet; add retailer/supplier/admin accounts before real users or public operation.
- SQLite single replica only; migrate to PostgreSQL and add backups before scaling.
- No payment processing, delivery integration, or real-time external mandi feed.
- Kubernetes monitoring manifests should be validated against the exact cluster distribution and its log/metrics permissions.
