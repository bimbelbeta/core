# Monitoring

Grafana at <https://grafana.bimbelbeta.com>, backed by Prometheus (30 days), Loki (14 days), and Tempo (7 days). Alloy collects everything. The files here are the source of truth: edit them, not the Coolify UI.

```bash
COOLIFY_URL=https://cl.bimbelbeta.com COOLIFY_TOKEN=… MONITORING_SERVICE_UUID=v1tqjforarprl4j7l5g9fa7q bun monitoring:deploy
```

The Grafana password and the settings below are environment variables of the `monitoring` service on Coolify.

- `DISCORD_ALERT_WEBHOOK_URL`: where alerts are posted. Empty means alerts only show in Grafana.
- `POSTGRES_HOST`: hostname of the database, which is its UUID on Coolify.
- `SERVICE_PASSWORD_POSTGRES`: password of the read-only `monitoring` role. A new database needs it once:

  ```sql
  CREATE ROLE monitoring LOGIN PASSWORD '…';
  GRANT pg_monitor TO monitoring;
  ```

The API sends traces when `OTEL_EXPORTER_OTLP_ENDPOINT` is set, which is `http://monitoring-alloy:4318` in production.

## Finding a request

In Explore, pick Tempo and search with TraceQL. Every API call has a `call_procedure` span that carries the caller (`user.email`, `user.id`, `user.role`), `rpc.method`, and the ids it was about, such as `tryout.id`, `attempt.id`, `subtest.id`, `question.id`, and `order.id`. `target_user.id` is the user an admin acted on.

```traceql
{ span.user.email = "siswa@example.com" }
{ span.user.email = "siswa@example.com" && span.tryout.id = 12 && status = error }
{ span.attempt.id = 345 }
{ span.rpc.method = "tryout.submitTryout" && status = error }
```

`tryout.startSubtest`, `submitSubtest`, `submitTryout`, and `toggleRaguRagu` do not carry `attempt.id`: search those by email and `tryout.id`.

## Finding a browser error

Crashed pages, uncaught errors, and requests that got no usable answer are posted to `/client-errors` and show in the "Browser errors" panel. Errors the API answered with are in "Errors" instead. While the API itself is down nothing can be posted, so an outage shows in the alerts, not here. Each one is also a trace that carries the caller and `page.path`:

```traceql
{ name = "POST /client-errors" && span.user.email = "siswa@example.com" }
{ name = "POST /client-errors" && span.page.path =~ "/tryout/.*" }
```
