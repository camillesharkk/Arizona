# Real-user performance analytics

The footer’s **Cookie settings** link opens the explicit performance measurement preference. The absence of a choice and a declined choice both leave collection off. An allowed choice applies to the next eligible document load on that browser. Declining stops future reports, including in other open tabs that observe the change. The preference controls the new GA4 performance event. PostHog’s independent Web Vitals autocapture is disabled in its browser configuration to avoid a parallel collector.

The root layout registers LCP, INP and CLS once per document using `web-vitals` 6.2.2. The installed Next.js 15.5 hook registers six reports on each mount and does not return observer cleanup, so this implementation uses three public library functions with a document-level registration guard. Each opted-in production document is sampled, and unsupported metrics are omitted. INP only appears after a measured interaction. The library reports its latest value on the relevant input or when the document becomes hidden. A later hide can revise a measurement with the same ID. Unchanged values are omitted. There is no application polling or unload handler.

The approved public types are `home`, `reviews`, `community`, `questions`, `practice`, and `study_guide`. A document’s initial public type stays fixed during client-side navigation; subsequent reports indicate that a client-side route change occurred. A navigation outside the public allowlist stops later reports for that document. The event forwards no query string, raw pathname, user ID, campaign details, payment or practice data, or performance entries. GA4 receives the site origin with `/` for both the document and referrer fields to override the tag defaults.

## GA4 event `web_vital`

- `metric_name` identifies `LCP`, `INP`, or `CLS`.
- `metric_id` is the library's transient measurement ID. It stays stable across revisions and changes for a new document or eligible back-forward cache restore.
- `metric_value` is the full current value. LCP and INP have `metric_unit=ms`. CLS has `metric_unit=score` and is neither rounded nor multiplied.
- `metric_revision` increases from `1` for each changed value. Use the row with the greatest revision for each `(metric_name, metric_id)` before counting or computing percentiles.
- `metric_navigation` is one of `navigate`, `reload`, `back-forward`, `back-forward-cache`, `prerender`, or `restore`. `route_context` is `document` or `after_client_navigation`; client-side route changes never start their own measurements.
- `page_type` is one of the six public types. `rum_version` is `1-web-vitals-6_2_2`. `rum_debug=1` marks analytics debug, acceptance, operations probe, or sandbox runs. Exclude those from natural-user results. The event additionally uses the existing internal traffic flag and GA4's `debug_mode` for a requested debug session.

## Verify reception and review results

1. Open the Cookie Policy in a test browser and select **Allow performance analytics**. In the same browser, enter `https://arizonanotaryprep.com/reviews/?analytics_debug=1` as a fresh navigation. Load the page, use a real control, and switch to another tab so the document becomes hidden. Keep the analytics browser session labeled as a debug run.
2. In the existing GA4 property, inspect **Admin → Data display → DebugView** for `web_vital` and verify the individual parameters. A request visible in developer tools proves the browser attempted delivery. A corresponding provider result is the separate reception check. If a property filter removes internal events, distinguish the visible network response from an observed DebugView event.
3. Use a rolling 28-day window, separately for each device category, page type and metric. For raw rows, discard `rum_debug=1`, retain only the highest revision for each metric ID, and report the resulting count and p75. Keep each metric's native unit, report its own count, and include the first and last dates in the window. GA4’s aggregate event count can include revisions and is not the deduplicated sample count. Optional measurement only covers browsers that enabled the preference and support each metric. This is distinct from the Chrome UX Report used by Search Console.

If an existing GA4 BigQuery export is available, use this query on the linked dataset to reproduce the aggregate. Substitute its dataset in `events_*`.

```sql
WITH records AS (
  SELECT event_timestamp, device.category AS device_category,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'metric_name') AS metric_name,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'metric_id') AS metric_id,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'page_type') AS page_type,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'metric_unit') AS unit,
    (SELECT value.int_value FROM UNNEST(event_params) WHERE key = 'metric_revision') AS revision,
    (SELECT COALESCE(value.double_value, CAST(value.int_value AS FLOAT64), value.float_value)
       FROM UNNEST(event_params) WHERE key = 'metric_value') AS metric_value,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'rum_debug') AS debug,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'rum_version') AS version
  FROM `project.analytics_property.events_*`
  WHERE event_name = 'web_vital'
    AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 28 DAY))
        AND FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY))
), latest AS (
  SELECT * FROM records
  WHERE debug = '0' AND version = '1-web-vitals-6_2_2' AND metric_id IS NOT NULL AND metric_value IS NOT NULL
  QUALIFY ROW_NUMBER() OVER (PARTITION BY metric_name, metric_id ORDER BY revision DESC, event_timestamp DESC) = 1
)
SELECT device_category, page_type, metric_name, unit, COUNT(*) AS sample_count,
  APPROX_QUANTILES(metric_value, 100)[OFFSET(75)] AS p75
FROM latest
GROUP BY device_category, page_type, metric_name, unit
ORDER BY device_category, page_type, metric_name;
```

- [Next.js Web Vitals reference](https://nextjs.org/docs/app/api-reference/functions/use-report-web-vitals)
- [Google Web Vitals measurement lifecycle](https://github.com/GoogleChrome/web-vitals#report-the-value-on-every-change)
- [Google Analytics DebugView troubleshooting](https://developers.google.com/analytics/devguides/collection/ga4/troubleshoot)
