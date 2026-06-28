// Netlify serverless function: proxies Yahoo Finance so the browser never hits
// a CORS wall. The dashboard calls /yahoo/<path>?<query>, which netlify.toml
// rewrites to this function. Mirrors what run_dashboard.py does locally.
exports.handler = async (event) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };

  // Strip the routing prefix to recover the Yahoo path (e.g. v8/finance/chart/JPM)
  let sub = (event.path || "")
    .replace(/^\/\.netlify\/functions\/yahoo/, "")
    .replace(/^\/yahoo/, "")
    .replace(/^\//, "");
  const qs = event.rawQuery ? "?" + event.rawQuery : "";

  const hosts = [
    "https://query1.finance.yahoo.com/",
    "https://query2.finance.yahoo.com/",
  ];
  let lastErr = "unknown";
  for (const host of hosts) {
    try {
      const r = await fetch(host + sub + qs, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
            "(KHTML, like Gecko) Chrome/124.0 Safari/537.36",
          Accept: "application/json,*/*",
        },
      });
      const body = await r.text();
      if (r.ok) return { statusCode: 200, headers, body };
      lastErr = "HTTP " + r.status;
    } catch (e) {
      lastErr = String(e);
    }
  }
  return { statusCode: 502, headers, body: JSON.stringify({ error: lastErr }) };
};
