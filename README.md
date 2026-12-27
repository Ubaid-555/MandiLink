# MandiLink — Phase 2

MandiLink is a course MVP for a Rawalpindi-focused fresh-produce marketplace concept. It provides retailer and supplier portals to compare sample produce offers, update demonstration prices, and place demonstration orders. Product, supplier, rating, and price records are seeded demonstration data; they are not live mandi data or verified commercial offers.

**Project team:** Ubaidullah Zubair (SAP ID 51650) and Dilawer Khalid (SAP ID 49085).

## Public demonstration

[Open MandiLink](https://sewing-atmosphere-acceptable-sandra.trycloudflare.com) — active temporary free Cloudflare Quick Tunnel. The connector registered over HTTP/2, but public HTTP checks timed out in the latest verification. The local NodePort health and portal routes returned HTTP 200; recheck the public address before relying on it.

This is not permanent cloud hosting and uptime is not guaranteed. The active Quick Tunnel forwards to local `http://localhost:30080`; during external evaluation, the local computer, Kubernetes cluster, internet connection, and tunnel process must remain running. The application has a `/metrics` endpoint for internal Prometheus scraping; no public metrics URL is provided here.

## Features

- Home page and distinct Retailer and Supplier portals.
- Produce catalogue and sample supplier offer comparison.
- Product, location, quality, price, and rating information in demonstration data.
- Demo order submission and recent order history.
- Supplier demo offer creation/update.
- `/health` reports application health and version from `VERSION`.
- `/metrics` exposes Prometheus request, latency, order, and price-update metrics.
- SQLite persistence for the single-replica course MVP.

## Architecture

The Flask/Gunicorn app runs in Docker and Kubernetes. SQLite data is stored on a PVC. GitHub Actions validates code, builds and scans the image, publishes to GHCR, and deploys on the configured workflow path. Prometheus scrapes app and infrastructure metrics; Grafana is configured to display Prometheus and Loki data. Node Exporter supplies host metrics. Loki stores logs and Promtail/Alloy configurations support collection.

![MandiLink Phase 2 DevOps architecture](docs/architecture.svg)

- [High-resolution architecture SVG](docs/architecture.svg)
- [Editable Mermaid architecture source](docs/architecture.mmd)
- [Submission report](SUBMISSION_REPORT.md)
- [Demo script](DEMO_SCRIPT.md)
- [Evidence checklist](EVIDENCE_CHECKLIST.md)
- [Viva preparation](VIVA_PREPARATION.md)

## Technology stack

- Python 3.12, Flask, Gunicorn, SQLite, `prometheus-client`
- HTML, CSS, JavaScript templates
- Docker multi-stage build and Docker Compose
- Kubernetes Deployment, Service, ConfigMap, Secret reference, and PersistentVolumeClaim
- GitHub Actions, GitHub Container Registry (GHCR), Trivy
- Prometheus, Grafana, Loki, Grafana Alloy, Promtail, Node Exporter, cAdvisor metrics, Helm

## Prerequisites

- Python 3.12 and pip for local development.
- Docker Desktop or another Docker Engine for container workflows.
- `kubectl` and a configured Kubernetes cluster for deployment.
- Helm for chart-managed monitoring operations.
- Git and access to the GitHub repository for CI/CD work.

## Local installation

From the repository root:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
$env:PYTHONPATH = 'src'
python src/app.py
```

Open <http://localhost:8080>. The app creates its SQLite database at `data/mandilink.db` by default; `DB_PATH` can configure the path.

## Docker build and run

```powershell
docker build -f docker/Dockerfile -t mandilink:local .
docker run --rm -p 8080:8080 -v mandilink-data:/data mandilink:local
```

Open <http://localhost:8080>. The named volume keeps SQLite data between container runs. Do not remove the volume if it contains data that must be retained.

Docker Compose is also configured:

```powershell
docker compose up --build
```

Stop the foreground process with `Ctrl+C`. Avoid volume-removal options because they delete persisted demonstration data.

## Kubernetes deployment

The application namespace is `mandilink`. The Service exposes NodePort `30080`, targeting container port `8080`. The Deployment uses one replica because SQLite is backed by a ReadWriteOnce PVC named `mandilink-data`.

Before deploying, inspect the image reference and existing resources. The repository manifests are under `k8s/`. A typical first deployment sequence is:

```powershell
kubectl apply -f k8s/namespace.yaml
kubectl -n mandilink create secret generic mandilink-secrets --from-literal=APP_SECRET_KEY='<generate-a-local-secret-value>'
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/pvc.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl rollout status deployment/mandilink -n mandilink
```

Supply a locally generated secret value in your terminal; never commit or publish it. Review the image setting in `k8s/deployment.yaml` before applying. For this SQLite setup, keep one replica and preserve the PVC.

Local service URL: <http://localhost:30080>. The project’s public demo URL is the temporary Quick Tunnel above. Do not apply the complete `monitoring/` manifest directory over the active Helm-managed observability resources.

## Application endpoints and API

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Home page |
| GET | `/retailer` | Retailer portal |
| GET | `/supplier` | Supplier portal |
| GET | `/health` | Health and app version JSON |
| GET | `/metrics` | Prometheus exposition format; internal scrape endpoint |
| GET | `/api/products` | Product catalogue |
| GET | `/api/suppliers` | Supplier directory |
| GET | `/api/prices` | Offers; optional `?product_id=1` filter |
| POST | `/api/prices` | Create/update a demo supplier offer |
| GET | `/api/stats` | Order count |
| GET | `/api/orders` | Latest orders |
| POST | `/api/orders` | Place a demo order |

Example local order request:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:8080/api/orders -ContentType 'application/json' -Body '{"retailer_name":"Demo Fruit Shop","product_id":1,"supplier_id":1,"quantity":5}'
```

## Tests and validation

```powershell
ruff check src
$env:PYTHONPATH = 'src'
python -m unittest discover -s src/tests -v
```

Previous repository validation passed Ruff and all 9 unit tests. Kubernetes manifest validation, Kustomize rendering, dashboard JSON/ConfigMap synchronization, and architecture SVG parsing also passed in the previous validation. Check [SUBMISSION_REPORT.md](SUBMISSION_REPORT.md) for scope and current evidence limitations.

## CI/CD architecture

The GitHub Actions workflow is `.github/workflows/cicd.yml`. It is configured for lint and tests, Docker build, Trivy scan, GHCR publishing, and Kubernetes deployment/version verification. The deploy job checks the live `/health` version against the repository `VERSION` value.

Historical successful run: [run 49936071125](https://github.com/Ubaid-555/MandiLink/actions/runs/49936071125), for committed SHA `5eb07b24584da40b6a7c9d8d09116f852bf7503c`. The updated workflow was pushed as commit `e7721fe22e0a255fb19c2a0825821f78f7e84e3e`; [run 52099546193](https://github.com/Ubaid-555/MandiLink/actions/runs/52099546193) passed lint, unit tests, image build, Trivy scan, and GHCR publishing. Its Kubernetes rollout timed out after 180 seconds while the new pod remained Pending. The previous image `ghcr.io/ubaid-555/mandilink:5eb07b2` was restored and the Deployment returned to 1/1. Do not present this run as a successful deployment.

## Monitoring architecture and current status

The active Prometheus, Grafana, and Loki Helm releases are in namespace `observability`. Prometheus scrapes MandiLink `/metrics`; the Grafana dashboard source is `monitoring/grafana/dashboard.json` and the matching ConfigMap is `monitoring/grafana/dashboard-configmap.yaml`. The dashboard UID is `mandilink-mvp`, repository version 7, with eight panels: HTTP request rate, P95/P99 latency, HTTP 5xx, node CPU, node memory, MandiLink logs, pod CPU, and pod memory. Datasource and sidecar configuration is under `monitoring/grafana/`.

Node Exporter is managed by the existing Prometheus Helm release and is configured with `--web.max-requests=100`. On 2026-12-27, Prometheus returned MandiLink HTTP request series, 32 `node_cpu_seconds_total` series, and healthy `mandilink` and Node Exporter scrape targets. Container CPU and memory cAdvisor queries returned no series.

**Current verification limits:** Grafana was in `CrashLoopBackOff` at 2/3 containers ready and its `/api/health` endpoint failed during the 2026-12-27 check. Loki returned HTTP 200 from `/ready`, and a recent MandiLink LogQL query returned 20 entries. Grafana dashboard panels should only be demonstrated if Grafana becomes reachable and the panels are verified at recording time.

Alloy configuration is in `monitoring/alloy/`. The cluster also has Promtail in `observability` and a separate monitoring stack in `monitoring`; verify the actual source before attributing a log stream to Alloy. Preserve Helm ownership and avoid creating duplicate monitoring installations.

## GitHub repository and project contributions

Repository: [Ubaid-555/MandiLink](https://github.com/Ubaid-555/MandiLink)

### Ubaidullah Zubair

**SAP ID: 51650** | **Role: Project Lead / DevOps / Application Development**

Responsibilities included project leadership, MandiLink application development, Retailer and Supplier portal implementation, Flask backend and API development, Docker containerization, Kubernetes deployment and orchestration, GitHub repository management, GitHub Actions CI/CD, GHCR publishing, Trivy scanning, Prometheus configuration, Grafana dashboards, Loki and Alloy logging, Node Exporter monitoring, application validation, DevOps documentation, and deployment troubleshooting/final verification.

### Dilawer Khalid

**SAP ID: 49085** | **Role: Team Member / Application Development / Testing / Documentation**

Contribution areas were application development, testing, and documentation, consistent with the supplied role. No specific module or test artifact is attributed beyond those areas.

## Project limitations

- Marketplace data is seeded demonstration content, not verified live data.
- Authentication, payments, delivery integration, and real transaction processing are not implemented.
- The SQLite database design is intended for one replica; production scaling requires a server database and backups.
- Grafana availability and pod CPU/memory metrics remain unverified; the current cAdvisor queries returned no pod resource series.
- The public Quick Tunnel is temporary and depends on local infrastructure remaining available.
- A local Docker image build succeeded on 2026-12-27. Run 52099546193 built, scanned, and published the full-SHA image, but the cluster rollout timed out; the Deployment was rolled back to the prior image and is healthy at 1/1.
