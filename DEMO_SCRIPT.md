# MandiLink Phase 2 — Live Demo Script (3–5 minutes)

Use this as a truthful live walkthrough. The public URL is a temporary Cloudflare Quick Tunnel. Keep the local computer, Kubernetes cluster, internet connection, and tunnel process running throughout external evaluation. Its availability is not guaranteed. Do not show credentials or expose a public `/metrics` URL.

## Before recording

1. Open the public endpoint and check `/health` returns HTTP 200, `healthy`, and the current version. The verified result supplied for this submission is `v1.0.0`.
2. Confirm the Retailer and Supplier pages load.
3. Check Kubernetes status with the commands below. Do not change or remove the MandiLink PVC.
4. Open the GitHub repository and Actions page. A historical run is available, but the current uncommitted workflow changes have not had a new run.
5. Check Grafana and Loki live availability. The latest Grafana Helm upgrade timed out; show those screens only if they are now reachable and their live data is verified.
6. Keep the recording unedited if required by the university. OBS Studio may be used if installed. Windows Xbox Game Bar can record with `Win+Alt+R` if enabled; confirm the capture indicator and save the original file.

## Timed presentation

### 0:00–0:20 — Project title and introduction

Show the title **MandiLink — Phase 2**. Introduce it as an individual fresh-produce marketplace MVP with retailer and supplier portals and a DevOps delivery pipeline. Explain briefly that supplier and price data is seeded demonstration data, not live mandi data.

### 0:20–1:10 — Public application and portals

Open these exact browser URLs:

- Home: <https://exempt-petition-she-duncan.trycloudflare.com/>
- Retailer: <https://exempt-petition-she-duncan.trycloudflare.com/retailer>
- Supplier: <https://exempt-petition-she-duncan.trycloudflare.com/supplier>

Show offer comparison and the demo order form on the Retailer portal, then the demo offer workflow on the Supplier portal. Avoid submitting a transaction unless intentionally changing demo data.

Say: “This public address is a temporary free Cloudflare Quick Tunnel. It requires the local host, cluster, internet connection, and tunnel process to stay available; it is not permanent cloud hosting.”

### 1:10–1:40 — Health and API

Open the public health endpoint:

- Health: <https://exempt-petition-she-duncan.trycloudflare.com/health>

Show the actual status and version visible at recording time. The verified response is HTTP 200, status `healthy`, version `v1.0.0`. Mention that `/metrics` is an internal Prometheus scrape endpoint; do not open or show a public `/metrics` URL.

### 1:40–2:15 — Kubernetes deployment

In PowerShell run:

```powershell
kubectl config current-context
kubectl get nodes
kubectl get pods -n mandilink
kubectl get deployments -n mandilink
kubectl get services -n mandilink
kubectl get pvc -n mandilink
```

Point out the MandiLink Deployment and Service and the `mandilink-data` PVC. Explain that one replica is used with SQLite persistence. Do not expose Secret values or alter the PVC.

### 2:15–3:00 — GitHub and CI/CD

Open the repository: <https://github.com/Ubaid-555/MandiLink>.

Show the actual successful historical workflow run: <https://github.com/Ubaid-555/MandiLink/actions/runs/49936071125>. Explain accurately: “This run succeeded for committed SHA `5eb07b24584da40b6a7c9d8d09116f852bf7503c`. It is historical and does not verify the current uncommitted workflow edits.”

#### Mandatory live code-change demonstration

The university demo requires a real code change on GitHub `main` followed by automatic CI/CD. Perform this live only after reviewing the current repository and confirming the workflow edits are ready to publish:

1. On the GitHub `main` branch, make a small genuine application version change in the root `VERSION` file (for example, the existing project’s intended version transition from `v1.0.0` to `v1.0.1`). Do not use a placeholder comment or fake result as the change.
2. Commit the change to `main` using the normal GitHub workflow authorized for the project.
3. Show the newly triggered Actions run and wait for its actual result. Do not claim success while jobs are running or failed.
4. After a successful deployment job, open the public `/health` endpoint and confirm its reported version matches the committed `VERSION` value.

The current uncommitted GitHub Actions workflow has not been verified by a new run. Do not claim that it already supports a successful live change until the new run actually passes. The assistant has not pushed any changes.

### 3:00–4:10 — Prometheus and Grafana (conditional)

Previously verified Prometheus queries returned MandiLink HTTP metrics and Node Exporter CPU/memory metrics. A prior local Prometheus access method, if the service name is confirmed in the current cluster, is:

```powershell
kubectl port-forward -n observability svc/prometheus-server 19090:80
```

Then browse to <http://localhost:19090/graph>. Port-forwarding requires the named Service to exist; verify it first with `kubectl get services -n observability` and use its actual name/port.

Grafana is at <http://localhost:31214>, but its latest Helm upgrade timed out and current availability is not verified. If it is unavailable, say so and continue without implying that the dashboard is live. If it is available, verify the dashboard UID `mandilink-mvp`, each displayed panel, and live timestamps/query results before showing it. Pod CPU/memory data was absent in the latest Prometheus query.

### 4:10–4:40 — Loki logs (conditional)

Show recent MandiLink logs in Grafana Explore or the dashboard only if a current query returns them. Recent log visibility has not been reverified. If logs cannot be confirmed, state this plainly and skip the live-log claim.

### 4:40–5:00 — Summary

Summarize the retailer/supplier MVP, Docker/Kubernetes packaging, automated CI/CD design, Prometheus application and node metrics previously verified, and the limits observed during this recording. Mention the temporary tunnel dependency and any unavailable Grafana, pod metrics, or Loki evidence.

## Recording output

Save the genuine original 3–5 minute recording using the university-required filename (suggested: `mandilink-phase2-demo.mp4`). Keep any screenshots genuine and unedited. See [EVIDENCE_CHECKLIST.md](EVIDENCE_CHECKLIST.md) for deliverables and evidence status.
