import type { VercelRequest, VercelResponse } from "@vercel/node";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { domain, email, apiToken, path } = req.body || {};

  if (!domain || !email || !apiToken || !path) {
    return res.status(400).json({ error: "Missing required fields: domain, email, apiToken, path" });
  }

  // Clean domain: strip protocol and any path
  const cleanDomain = domain.replace(/^https?:\/\//, "").split("/")[0].replace(/\/+$/, "");

  const jiraUrl = `https://${cleanDomain}${path.startsWith("/") ? path : "/" + path}`;
  const auth = Buffer.from(`${email}:${apiToken}`).toString("base64");

  console.log(`[Jira Proxy] -> GET ${jiraUrl}`);

  try {
    const response = await fetch(jiraUrl, {
      method: "GET",
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    });

    const contentType = response.headers.get("content-type") || "";
    let data;

    if (contentType.includes("application/json")) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      console.log(`[Jira Proxy] Jira returned ${response.status} for ${jiraUrl}`);
      const errorMsg =
        typeof data === "string"
          ? data
          : data.errorMessages?.join(", ") || data.message || `Jira returned ${response.status}`;
      return res.status(response.status).json({
        error: errorMsg,
        url: jiraUrl,
        details: data,
      });
    }

    return res.status(200).json(data);
  } catch (err: any) {
    console.error(`[Jira Proxy] Error: ${err.message} for ${jiraUrl}`);
    return res.status(500).json({
      error: `Failed to connect to Jira: ${err.message}`,
      url: jiraUrl,
      hint: `Make sure "${cleanDomain}" is correct.`,
    });
  }
}
