# MandiLink — Phase 2

**University project submission report**
**Project type:** Two-member team project | **Application version verified at public endpoint:** `v1.0.0` (2026-12-27)

## 1. Project introduction

MandiLink is a fresh-produce marketplace MVP based on a Rawalpindi-focused project concept. It provides separate retailer and supplier interfaces for viewing sample produce offers, comparing supplier details, updating demonstration prices, and placing demonstration orders. The application is a course prototype: its catalogue, suppliers, ratings, and prices are seeded sample data, not verified live market information.

The current temporary public address is [https://sewing-atmosphere-acceptable-sandra.trycloudflare.com](https://sewing-atmosphere-acceptable-sandra.trycloudflare.com). Its Cloudflare connector registered over HTTP/2, but public HTTP requests timed out in the latest check. Local NodePort `/health`, home, Retailer, and Supplier routes returned HTTP 200. This is a temporary free Cloudflare Quick Tunnel, not permanent cloud hosting. The local computer, Kubernetes cluster, internet connection, and tunnel process must remain running during external evaluation. Availability is not guaranteed. The public application exposes endpoints; the report intentionally does not provide a public `/metrics` link.

## 2. Problem statement

Retailers may need to compare produce offers, quality information, prices, and supplier locations across fragmented channels. MandiLink demonstrates a shared interface for reviewing this information and a supplier workflow for maintaining sample offers. The current project demonstrates the workflow and DevOps delivery practices; it does not provide live mandi feeds, verified supplier identities, or real transactions.

## 3. Project objectives

- Build retailer and supplier workflows around a shared produce catalogue.
- Demonstrate offer comparison, sample price updates, and order submission.
- Package the Flask application as a Docker image and deploy it to Kubernetes.
- Automate linting, tests, image build, vulnerability scanning, publishing, and deployment with GitHub Actions.
- Collect application and node metrics and provide a path for centralized logs and dashboards.
- Document deployment, validation, limitations, and evidence requirements.

## 4. Application and DevOps architecture

The browser reaches a Flask/Gunicorn application in Kubernetes. The application uses SQLite stored on a PersistentVolumeClaim and is configured as a single replica. GitHub Actions validates code, builds an image, scans it with Trivy, publishes it to GitHub Container Registry (GHCR), and deploys the image through the configured runner workflow. Prometheus scrapes application and infrastructure metrics. Grafana is configured to present Prometheus and Loki data. Loki is the log store; Promtail and Grafana Alloy configurations are present in the repository/cluster environment. Node Exporter supplies host metrics. The architecture sources are [docs/architecture.svg](docs/architecture.svg) and [docs/architecture.mmd](docs/architecture.mmd).

The active Prometheus, Grafana, and Loki Helm releases use the `observability` namespace. A separate monitoring stack also exists in `monitoring`; it must not be mistaken for the active Helm-managed stack or applied wholesale over it.

## 5. Application functionality

### Retailer portal

- Browse the sample produce catalogue.
- Compare supplier offers by price, location, quality grade, and rating.
- Filter or search sample offers.
- Submit a demonstration order and review recent order history.

### Supplier portal

- Review the supplier workspace and marketplace listings.
- Create or update a demonstration offer with a product, price, and quality grade.
- Review order activity presented by the demonstration interface.

These actions use the MVP database and do not represent real commercial transactions.

## 6. Technology stack

- Python 3.12, Flask, Gunicorn, SQLite, and `prometheus-client`.
- HTML, CSS, and JavaScript templates.
- Docker multi-stage image build and Docker Compose for local use.
- Kubernetes Deployment, Service, ConfigMap, Secret reference, and PVC.
- GitHub Actions, GitHub Container Registry, and Trivy.
- Prometheus, Grafana, Loki, Grafana Alloy, Promtail, Node Exporter, and cAdvisor metrics.
- Helm for the chart-managed observability releases.

## 7. Docker containerization

The Dockerfile uses a Python builder stage and a slim runtime stage. The runtime executes Gunicorn as a non-root user and exposes application port `8080`. Docker Compose maps the application to local port `8080` and stores SQLite data in the named `mandilink-data` volume.

**Verification status:** A local Docker Desktop build of `mandilink:local-validation` succeeded on 2026-12-27. This local build does not verify a new Trivy scan or GHCR publish; those require a new GitHub Actions run.

## 8. Kubernetes deployment

MandiLink runs in namespace `mandilink`. Its Deployment is configured for one replica; the Service exposes NodePort `30080` and targets container port `8080`. The SQLite database uses the `mandilink-data` PVC mounted at `/data`. On 2026-12-27, the Deployment was 1/1 and rollout status succeeded; `mandilink-data` remained Bound. Local `/health` returned HTTP 200 with version `v1.0.0`; the current public tunnel request timed out.

Keep the application at one replica with this SQLite storage design. Do not delete its PVC. The public tunnel depends on the local computer, cluster, internet connection, and tunnel process remaining available.

## 9. CI/CD, GitHub Actions, and GHCR

The workflow in `.github/workflows/cicd.yml` defines lint and unit-test checks, Docker image build, Trivy scan, GHCR publishing, and a Kubernetes deployment/version check. The deployment verification compares the live `/health` version with the repository `VERSION` value.

Historical GitHub Actions run [49936071125](https://github.com/Ubaid-555/MandiLink/actions/runs/49936071125) succeeded for SHA `5eb07b24584da40b6a7c9d8d09116f852bf7503c`. Updated workflow commit `e7721fe22e0a255fb19c2a0825821f78f7e84e3e` ran as [52099546193](https://github.com/Ubaid-555/MandiLink/actions/runs/52099546193). Lint, unit tests, image build, Trivy scan, and GHCR publishing passed. Deployment updated to the immutable SHA image, but rollout timed out after 180 seconds because the replacement pod remained Pending. The old pod stayed Ready; rollback restored image `ghcr.io/ubaid-555/mandilink:5eb07b2` and the Deployment is 1/1. The MandiLink runner service is Stopped under `NT AUTHORITY\NETWORK SERVICE`; that profile has no kubeconfig, so the workflow was connected through a temporary interactive runner session for this verification. No new deployment success is claimed.

GHCR is the configured image registry. Run 52099546193 successfully published `ghcr.io/ubaid-555/mandilink:e7721fe22e0a255fb19c2a0825821f78f7e84e3e`; its Trivy scan passed. The image rollout did not complete, and the cluster remains on its prior working image.

## 10. Prometheus monitoring

Prometheus is deployed through the `prometheus` Helm release in `observability` (revision 3). On 2026-12-27 the pod was 2/2 ready, the `up` query returned 14 series, MandiLink HTTP request series were present, and Node Exporter CPU series were present. The app exposes request, latency, order, and price-update metrics on its internal scrape endpoint.

**Current verification:** MandiLink HTTP request metrics and Node Exporter CPU series were returned; the node exporter target was up. **Unavailable in the latest query:** `container_cpu_usage_seconds_total` and `container_memory_working_set_bytes` series. A cAdvisor scrape job being up does not establish that pod resource data is available.

## 11. Grafana dashboard

The repository dashboard has UID `mandilink-mvp`, version 7, and eight panels: HTTP request rate, P95/P99 latency, HTTP 5xx rate, node CPU, node memory, MandiLink logs, pod CPU, and pod memory. On 2026-12-27 the live ConfigMap was synchronized with `monitoring/grafana/dashboard.json`; the datasource UIDs are `prometheus` and `loki`.

On 2026-12-27 the Grafana pod was in `CrashLoopBackOff` at 2/3 containers ready and its local `/api/health` request failed, so the live dashboard is not currently verified. Its admin Secret and `helm.sh/resource-policy: keep` annotation were left untouched. The pod uses an `emptyDir` for Grafana data, so replacing it to change startup probes could discard its current database; no such rollout was attempted. The repository dashboard and its eight panels are verified, while live panel data remains pending. Pod CPU and memory data were absent in the latest Prometheus verification.

## 12. Loki, Alloy, and centralized logging

On 2026-12-27 the Loki pod was 1/1 ready, `/ready` returned HTTP 200, and a recent MandiLink LogQL query returned one stream with 20 entries. Promtail was present in `observability`; an Alloy pod/configuration was present in the separate `monitoring` stack. Do not attribute the verified stream to Alloy without checking its source.

## 13. Node Exporter and resource monitoring

The existing Helm-managed Node Exporter is used; no second installation is required. Its request limit was configured as `--web.max-requests=100`. Node CPU and memory metrics were previously queried successfully from Prometheus. Filesystem and network collection are part of the host exporter configuration. Pod CPU and memory metrics remain unavailable in the latest query.

## 14. API documentation

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Home/dashboard |
| GET | `/retailer` | Retailer portal |
| GET | `/supplier` | Supplier portal |
| GET | `/health` | Health status and application version |
| GET | `/metrics` | Prometheus-format application metrics (internal monitoring endpoint) |
| GET | `/api/products` | Product catalogue |
| GET | `/api/suppliers` | Supplier directory |
| GET | `/api/prices` | Offers, optionally filtered by product |
| POST | `/api/prices` | Create or update a demonstration offer |
| GET | `/api/stats` | Order count |
| GET | `/api/orders` | Recent orders |
| POST | `/api/orders` | Submit a demonstration order |

## 15. Testing and validation results

| Check | Result |
|---|---|
| Ruff (`ruff check src`) | Passed on 2026-12-27 |
| Unit tests | 9 passed on 2026-12-27 |
| `kubectl kustomize k8s` | Passed on 2026-12-27 |
| Dashboard JSON and live ConfigMap synchronization | Passed; UID `mandilink-mvp`, version 7, eight panels |
| Architecture SVG XML validation | Passed on 2026-12-27 |
| Prometheus app and Node Exporter metrics | MandiLink HTTP series and node CPU/memory series returned; relevant targets were up |
| Prometheus cAdvisor pod CPU/memory series | No series returned |
| Grafana current availability | `CrashLoopBackOff`, 2/3 containers ready; `/api/health` failed |
| Recent MandiLink logs in Loki | One stream and 20 entries returned on 2026-12-27 |
| Local Docker image build | Passed on 2026-12-27 |
| GitHub Actions run for workflow commit `e7721fe` | Lint, tests, image build, Trivy scan, and GHCR publish passed; rollout timed out and was rolled back |
| Local `/health` | HTTP 200, `healthy`, `v1.0.0` on 2026-12-27 |
| Current public tunnel `/health` | Timed out in latest check; reachability pending |

These are the latest available project results; pending items should be checked again before being represented as live evidence.

## 16. Deployment instructions

For local development, install the dependencies from `requirements-dev.txt` and run the Flask application as documented in [README.md](README.md). For Docker, build the image from the repository Dockerfile and run it with the documented port and persistent data volume. For Kubernetes, review the existing `k8s/` manifests and image reference, then apply resources to a prepared cluster using the documented namespace, Secret, PVC, Deployment, and Service sequence. Preserve the `mandilink-data` PVC and keep one replica while SQLite is used.

For the live demonstration, use the temporary Quick Tunnel URL and verify `/health` first. Keep the local host, cluster, network connection, and tunnel process running. Do not promise permanent availability.

## 17. Challenges and solutions

- Node Exporter reported HTTP 503 errors under concurrent requests. The existing Helm-managed installation was configured with `--web.max-requests=100`, and node metrics were subsequently verified.
- Chart-managed monitoring resources coexist with a separate `monitoring` namespace stack. Namespace and Helm ownership must be checked to avoid duplicate installations or conflicting resources.
- Grafana persistence upgrades encountered a Secret ownership conflict and later a timeout. The current Grafana availability is not verified; the existing admin password must remain protected.
- Pod resource metrics were not returned by the latest Prometheus query, so those dashboard panels cannot currently be claimed as live.
- The MandiLink runner service is stopped under `NT AUTHORITY\NETWORK SERVICE`. Its profile has no kubeconfig, and Windows permissions prevented installing a protected service copy. Run 52099546193 used a temporary interactive runner session; its application rollout timed out.
- A temporary Cloudflare Quick Tunnel provides a public demo path but depends on local infrastructure and does not guarantee uptime.

## 18. Limitations

- Supplier, rating, product, and offer content is sample data.
- Authentication, authorization, payment, delivery, and verified supplier onboarding are outside the current MVP.
- SQLite storage is intended for a single application replica; production scaling needs a server database and backup strategy.
- Grafana current availability and cAdvisor pod resource data are unavailable as detailed above. A direct Loki query did return recent MandiLink logs.
- The public URL is a temporary tunnel, not permanent cloud hosting.
- Run 52099546193 passed checks, build, scan, and publish, but the Kubernetes rollout timed out and was rolled back to the prior healthy image.

## 19. Future improvements

- Move to a managed production database before scaling replicas.
- Add authentication and role-based access for retailers, suppliers, and administrators.
- Integrate verified supplier onboarding and trusted market data.
- Restore and verify Grafana readiness, pod CPU/memory metrics, and recent Loki log queries.
- Consolidate monitoring ownership and document one active stack.
- Add durable backup, TLS, alerting, and a stable hosted evaluation environment.

## 20. Conclusion

MandiLink Phase 2 demonstrates the application, container, Kubernetes, CI/CD, and observability components of a marketplace MVP. On 2026-12-27 the local Kubernetes application returned the expected `v1.0.0` health response, and a local Docker image build succeeded. Run 52099546193 passed code checks, image build, scan, and publishing, but its new image rollout timed out with a Pending pod; rollback left the prior image running 1/1 and the PVC Bound. The temporary tunnel connector registered, but public health requests timed out. Prometheus application and node series and recent Loki log entries were returned. The repository contains the synchronized eight-panel dashboard and architecture documentation. Grafana remains unavailable and cAdvisor pod resource series are absent. These limitations are stated so the submission and demonstration reflect the evidence accurately.

## 21. Project team and contributions

### Ubaidullah Zubair

**SAP ID: 51650**

**Role: Project Lead / DevOps / Application Development**

Responsibilities included:

1. MandiLink application development.
2. Retailer and Supplier portal implementation.
3. Flask backend and API development.
4. Docker containerization.
5. Kubernetes deployment and orchestration.
6. GitHub repository management.
7. GitHub Actions CI/CD pipeline implementation.
8. GitHub Container Registry image publishing.
9. Trivy container vulnerability scanning.
10. Prometheus metrics collection and configuration.
11. Grafana dashboards and visualization.
12. Loki and Alloy centralized logging.
13. Node Exporter resource monitoring.
14. Application testing and validation.
15. DevOps architecture and technical documentation.
16. Deployment troubleshooting and final verification.

### Dilawer Khalid

**SAP ID: 49085**

**Role: Team Member / Application Development / Testing / Documentation**

Contribution areas were application development, testing, and documentation, consistent with the supplied role. No specific module or test artifact is attributed beyond those areas.

## 22. Six mandatory submission deliverables

1. **Public GitHub repository:** [Ubaid-555/MandiLink](https://github.com/Ubaid-555/MandiLink).
2. **Public application endpoint:** [Temporary Cloudflare Quick Tunnel](https://sewing-atmosphere-acceptable-sandra.trycloudflare.com); connector registered, but public health requests timed out in the latest check. Local health returned HTTP 200/version `v1.0.0`; recheck the public endpoint before evaluation.
3. **Grafana dashboard evidence:** Exported dashboard JSON is in the repository. Genuine screenshots showing live metrics and Loki logs remain pending; latest Grafana availability is not verified.
4. **High-resolution DevOps architecture diagram:** [SVG diagram](docs/architecture.svg) and [editable Mermaid source](docs/architecture.mmd), representing GitHub → GitHub Actions → GHCR → Kubernetes → Prometheus/Grafana/Loki.
5. **Unedited 3–5 minute live verification video:** Pending recording. It must show the application, a real GitHub `main` branch code change, the resulting automatic CI/CD run, public endpoint verification, and observability where available.
6. **Complete README and documentation:** This report, [README.md](README.md), [demo script](DEMO_SCRIPT.md), [evidence checklist](EVIDENCE_CHECKLIST.md), and [viva preparation](VIVA_PREPARATION.md) document setup, APIs, architecture, evidence status, and both team members' roles and contribution areas.
