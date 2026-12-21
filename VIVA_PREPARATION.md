# MandiLink Phase 2 — Viva Preparation

Use these concise answers as prompts and explain the implementation in your own words. Current verification limits are stated explicitly; do not present pending checks as successful.

Project repository: [Ubaid-555/MandiLink](https://github.com/Ubaid-555/MandiLink). Public demo: [temporary Cloudflare Quick Tunnel](https://exempt-petition-she-duncan.trycloudflare.com); availability depends on the local host, cluster, network, and tunnel process.

## Application and containerization

1. **What is MandiLink?**
   It is a fresh-produce marketplace MVP with retailer and supplier portals for viewing seeded sample offers, updating demonstration prices, and placing demonstration orders. It is not connected to verified live mandi data.

2. **What is Docker?**
   Docker builds and runs applications as containers from images. MandiLink’s image packages its Python application and runtime dependencies consistently.

3. **What is a Dockerfile?**
   It is the declarative build recipe for an image. MandiLink uses a Python multi-stage build and a slim runtime, then runs Gunicorn as a non-root user on port 8080.

4. **What is Docker Compose used for here?**
   It runs the application locally with its port mapping and named `mandilink-data` volume for SQLite data persistence.

5. **How is Docker different from Kubernetes?**
   Docker builds and runs container images. Kubernetes schedules containers and manages desired replicas, service discovery, probes, and rollout behavior across a cluster.

6. **Was the latest Docker build verified?**
   No. Earlier project work reported successful builds, but the latest build was not verified because Docker Desktop engine access failed during the latest check.

## Kubernetes

7. **What is a Pod?**
   A Pod is Kubernetes’ smallest scheduled workload unit and contains one or more containers. MandiLink runs in a pod managed by its Deployment.

8. **What does a Deployment do?**
   It keeps the requested number of pods running and manages rolling updates. MandiLink is configured as one replica because it uses SQLite on a ReadWriteOnce PVC.

9. **What does the MandiLink Service do?**
   It selects MandiLink pods and exposes application port 8080 through NodePort 30080 in the local cluster.

10. **Why use namespaces?**
    Namespaces organize and scope resources. MandiLink is in `mandilink`; active Prometheus, Grafana, and Loki Helm releases use `observability`. A separate `monitoring` namespace stack also exists.

11. **What is a ConfigMap?**
    A ConfigMap stores non-secret configuration, such as application settings or dashboard provisioning content.

12. **What is a Secret?**
    A Secret is intended for sensitive values such as passwords and application keys. Secret contents must not be committed or shown in evidence. The Grafana admin password must remain unchanged.

13. **What is a PersistentVolumeClaim?**
    A PVC requests persistent storage for a workload. MandiLink uses the `mandilink-data` PVC mounted at `/data` to retain its SQLite database; it must not be removed during demonstrations.

14. **Why is MandiLink single replica?**
    The current SQLite file and ReadWriteOnce storage are designed for one application replica. A multi-replica production design should move to a server database and define backup/restore procedures.

15. **What do readiness and liveness probes do?**
    Readiness controls whether a pod receives Service traffic. Liveness detects a stuck container so Kubernetes can restart it. MandiLink checks `/health` for these probes.

## CI/CD and security

16. **What does CI/CD mean?**
    Continuous integration validates changes automatically; continuous delivery/deployment packages and releases them. MandiLink’s workflow is configured for lint, tests, image build, Trivy scan, GHCR publish, and Kubernetes deployment/version verification.

17. **What is GitHub Actions in this project?**
    It runs `.github/workflows/cicd.yml` when configured GitHub events occur. Its deployment job checks rollout and compares the live `/health` version with `VERSION`.

18. **What is GHCR?**
    GitHub Container Registry stores the Docker image produced by the workflow so a deployment can pull the published image.

19. **What does Trivy scan?**
    Trivy scans the built container image for operating-system and library vulnerabilities. The workflow is configured to fail for qualifying unfixed Critical or High findings.

20. **What is Helm?**
    Helm packages Kubernetes resources as charts and tracks named releases, values, and revisions. The observability Prometheus, Grafana, and Loki instances are Helm-managed.

21. **What successful GitHub Actions result can be cited?**
    Historical run `49936071125` succeeded for committed SHA `5eb07b24584da40b6a7c9d8d09116f852bf7503c`. It does not verify the current uncommitted workflow edits; a new run is pending.

22. **How should the live version-change demo be shown?**
    Make a real code/version change on GitHub `main`, let Actions trigger, show the actual new run to completion, then verify `/health` reports the committed `VERSION`. Do not substitute the historical run or claim success before it passes.

## Observability

23. **What is Prometheus?**
    Prometheus scrapes and stores time-series metrics, then evaluates PromQL queries. It previously returned MandiLink HTTP metrics and Node Exporter CPU/memory metrics.

24. **What is Grafana?**
    Grafana displays queries from datasources such as Prometheus and Loki in dashboards. MandiLink’s repository dashboard has UID `mandilink-mvp` and eight panels. The latest Grafana Helm upgrade timed out, so current availability is pending verification.

25. **What does Loki do?**
    Loki stores log streams indexed by labels and supports LogQL queries. Loki was previously running, but recent MandiLink log visibility has not been reverified.

26. **What does Grafana Alloy do?**
    Alloy is an observability collector that can discover and forward telemetry. Alloy configuration exists in the repository and a separate `monitoring` stack; Promtail was also present in `observability`. Verify which collector supplies a log stream before attributing it.

27. **What does Node Exporter monitor?**
    It exposes host operating-system metrics including CPU, memory, filesystem, and network data. The active instance is managed through the Prometheus Helm release and uses `--web.max-requests=100`.

28. **What is cAdvisor used for?**
    cAdvisor exposes container resource metrics, such as CPU usage and working-set memory. The latest Prometheus queries returned no `container_cpu_usage_seconds_total` or `container_memory_working_set_bytes` series.

29. **What is an HTTP counter?**
    A counter increases as events occur and does not normally decrease. Prometheus `rate()` estimates the per-second increase across a time window, for example HTTP requests by status.

30. **What are P95 and P99 latency?**
    P95 is the request duration at or below which 95% of observations fall; P99 is the equivalent 99th percentile. MandiLink’s dashboard computes these with `histogram_quantile` over request-duration buckets.

31. **What is the difference between monitoring and logging?**
    Metrics summarize numeric behavior over time and are queried with PromQL. Logs are event records and are queried from Loki with LogQL.

32. **Why are pod CPU and memory panels not currently claimed as live?**
    The latest Prometheus query returned no cAdvisor CPU or working-set memory series. The panels must be verified after those series are available.

33. **What is the current Grafana status?**
    The latest Helm upgrade timed out and current Grafana availability has not been verified. Earlier dashboard verification does not prove current availability.

34. **What should be said about the public URL?**
    It is a temporary free Cloudflare Quick Tunnel verified at `/health` with HTTP 200 and `v1.0.0`. The local host, cluster, network, and tunnel process must remain available; uptime is not guaranteed.

35. **What tests and checks have passed?**
    Previous repository validation passed Ruff, nine unit tests, Kubernetes resource YAML validation, Kustomize rendering, dashboard JSON/ConfigMap synchronization, and architecture SVG parsing. State these as previous validation results, and separately disclose the current pending Grafana, Loki, pod metrics, Docker build, and new CI run checks.

## Project contribution

36. **Who completed the project and what was the role?**
    This is an individual project completed by Ubaidullah Zubair, SAP ID 51650, as Project Developer and DevOps Engineer. Contributions covered application and portal development, Flask APIs, Docker, Kubernetes, GitHub and Actions, GHCR, Trivy, Prometheus, Grafana, Loki/Alloy, Node Exporter, testing, documentation, troubleshooting, and final verification.
