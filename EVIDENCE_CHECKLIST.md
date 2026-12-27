# MandiLink Phase 2 — Submission Evidence Checklist

Use genuine, unedited evidence. Do not create simulated screenshots or claim an unavailable service is live. Store evidence in `submission/evidence/` if that directory is used by the submission process. Avoid showing credentials, tokens, Secret values, or kubeconfig content.

## Six mandatory university deliverables

### 1. Public GitHub repository

- [x] Repository URL: [https://github.com/Ubaid-555/MandiLink](https://github.com/Ubaid-555/MandiLink)
- [ ] Confirm the repository is public and the submitted branch includes the final documentation.

### 2. Live public MandiLink application endpoint

- [x] Current endpoint: [https://sewing-atmosphere-acceptable-sandra.trycloudflare.com](https://sewing-atmosphere-acceptable-sandra.trycloudflare.com); the connector registered over HTTP/2.
- [ ] Verify public `/health` and portal routes; latest public requests timed out. Local NodePort routes returned HTTP 200 and local `/health` returned `healthy`, version `v1.0.0`.
- [ ] Capture genuine browser evidence of the home, Retailer, and Supplier views and health response.
- [ ] Before evaluation, confirm the local computer, Kubernetes cluster, internet connection, and Cloudflare Quick Tunnel process are running.
- [ ] State that this is a temporary free tunnel; do not promise uptime or describe it as permanent cloud hosting.

### 3. Grafana dashboard evidence

- [x] Dashboard JSON and live ConfigMap are synchronized; UID `mandilink-mvp`, repository version 7, eight panels.
- [ ] Confirm live Grafana availability immediately before recording; on 2026-12-27 the pod was in `CrashLoopBackOff` at 2/3 ready and `/api/health` failed.
- [ ] Export or retain the dashboard JSON required by the course.
- [ ] Capture a genuine screenshot showing live HTTP rate, P95/P99 latency, HTTP 5xx, node CPU/memory, and Loki logs if each is available.
- [ ] Verify pod CPU/memory panels before representing them as live; the latest Prometheus query returned no cAdvisor series.
- [ ] Suggested filenames: `grafana-http-metrics.png`, `grafana-node-resources.png`, `grafana-loki-logs.png`.

### 4. High-resolution DevOps architecture diagram

- [x] SVG diagram: `docs/architecture.svg`.
- [x] Editable source: `docs/architecture.mmd`.
- [x] Diagram references the intended flow: GitHub → GitHub Actions → GHCR → Kubernetes → Prometheus/Grafana/Loki.
- [ ] Review the rendered high-resolution SVG and include it in the university submission package.

### 5. Unedited 3–5 minute live verification demo video

- [ ] Record one unedited 3–5 minute demonstration using `DEMO_SCRIPT.md`.
- [ ] Show application functionality and public endpoint health.
- [ ] Show an actual code change made on GitHub `main`, the automatically triggered workflow, and the updated version response after successful deployment.
- [ ] Do not present historical workflow run 49936071125 as the new code-change run.
- [ ] Show Grafana and Loki only if currently reachable and their displayed data is verified.
- [ ] Save the original recording as `mandilink-phase2-demo.mp4` or the course-required filename.

### 6. Complete README and documentation

- [x] README includes project overview, setup, Docker, Kubernetes, endpoints, CI/CD, monitoring, architecture references, tunnel limitations, and both team members' roles and responsibilities.
- [x] `SUBMISSION_REPORT.md` includes project information, verified/pending status, limitations, conclusion, and both member contribution details.
- [x] `DEMO_SCRIPT.md` and this evidence checklist are prepared.
- [x] `VIVA_PREPARATION.md` contains technical questions and answers.
- [ ] Review the final repository copy after the documentation changes are included in the submitted branch/archive.

## Useful supporting evidence

### Application

- [ ] `mandilink-home.png` — public or local home page.
- [ ] `retailer-portal.png` — Retailer portal.
- [ ] `supplier-portal.png` — Supplier portal.
- [ ] `health-version.png` — genuine `/health` response with `v1.0.0` or the actual version observed during recording.

### Kubernetes and CI/CD

- [ ] `kubernetes-mandilink.png` — node, MandiLink pods, Deployment, Service, and PVC status. Do not expose Secret contents.
- [x] Historical workflow link: [run 49936071125](https://github.com/Ubaid-555/MandiLink/actions/runs/49936071125), successful for committed SHA `5eb07b24584da40b6a7c9d8d09116f852bf7503c`.
- [x] Record workflow run [52099546193](https://github.com/Ubaid-555/MandiLink/actions/runs/52099546193): lint/tests, build, Trivy, and publish passed; rollout timed out and was rolled back. A successful version-change deployment demo remains pending.
- [ ] `version-change-demo.png` — only after new CI/CD succeeds and the live version matches the change.

### Monitoring

- [x] On 2026-12-27 Prometheus returned MandiLink HTTP series and Node Exporter CPU series; relevant scrape targets were up.
- [ ] Capture a genuine Prometheus query screenshot during the demo if useful.
- [ ] Grafana availability and dashboard panels: pending fresh verification.
- [ ] Pod CPU/memory metrics: pending; latest cAdvisor queries returned no series.
- [x] On 2026-12-27 the Loki readiness endpoint returned HTTP 200 and a MandiLink LogQL query returned 20 entries.

## Recording safety and accuracy

- [ ] Keep the tunnel host, cluster, internet, and tunnel process running while the public URL is being evaluated.
- [ ] Do not display passwords, tokens, Secret data, or kubeconfig credentials.
- [ ] Do not show the public `/metrics` endpoint.
- [ ] Do not fabricate screenshots, logs, dashboard data, or CI results.
- [ ] Clearly disclose unavailable panels or services at recording time.
