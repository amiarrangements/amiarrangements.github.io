const eventTypes = new Set(["license_accepted", "download_started"]);

function corsHeaders(origin, allowedOrigin) {
  return {
    "Access-Control-Allow-Origin": origin === allowedOrigin ? origin : allowedOrigin,
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
  });
}

function cleanString(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN || "https://amiarrangements.github.io";
    const headers = corsHeaders(origin, allowedOrigin);

    if (request.method === "OPTIONS") {
      if (origin !== allowedOrigin) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers });
    }

    if (url.pathname === "/counts" && request.method === "GET") {
      if (origin && origin !== allowedOrigin) {
        return json({ error: "Origin not allowed" }, 403, headers);
      }

      const result = await env.DB.prepare(
        `SELECT file_name, SUM(download_count) AS download_count
         FROM (
           SELECT file_name, COUNT(*) AS download_count
           FROM download_events
           WHERE event_type = 'download_started'
           GROUP BY file_name
           UNION ALL
           SELECT file_name, baseline_count AS download_count
           FROM download_count_baselines
         )
         GROUP BY file_name
         ORDER BY file_name`
      ).all();
      const counts = Object.fromEntries(
        result.results.map((row) => [row.file_name, Number(row.download_count)])
      );
      return json(
        { counts, updatedAt: new Date().toISOString() },
        200,
        { ...headers, "Cache-Control": "public, max-age=30, stale-while-revalidate=30" }
      );
    }

    if (url.pathname !== "/events" || request.method !== "POST") {
      return json({ error: "Not found" }, 404, headers);
    }
    if (origin !== allowedOrigin) {
      return json({ error: "Origin not allowed" }, 403, headers);
    }

    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (contentLength > 4096) return json({ error: "Request too large" }, 413, headers);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400, headers);
    }

    const eventType = cleanString(body.eventType, 32);
    const piece = cleanString(body.piece, 240);
    const fileName = cleanString(body.fileName, 240);
    const licenseVersion = cleanString(body.licenseVersion, 40);
    const clientTime = cleanString(body.clientTime, 40);
    const sessionId = cleanString(body.sessionId, 80);
    const suppliedReceiptId = cleanString(body.receiptId, 80);

    if (!eventTypes.has(eventType) || !piece || !fileName || !licenseVersion || !sessionId) {
      return json({ error: "Missing or invalid event fields" }, 400, headers);
    }

    const id = crypto.randomUUID();
    const receiptId = eventType === "license_accepted" ? id : suppliedReceiptId;
    await env.DB.prepare(
      `INSERT INTO download_events
       (id, event_type, receipt_id, piece, file_name, license_version, client_time, session_id, origin)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      eventType,
      receiptId,
      piece,
      fileName,
      licenseVersion,
      clientTime,
      sessionId,
      origin
    ).run();

    return json({ ok: true, eventId: id, receiptId }, 201, headers);
  },
};
