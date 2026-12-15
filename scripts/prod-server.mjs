/**
 * Lightweight Zero-dependency Production Node Server for Docker & Self-Hosting
 * Serves Vite static build from /dist, handles API routes from /api, and provides health checks.
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "dist");
// api-build/ (from scripts/build-api.mjs) holds every route as JS, including the .ts ones.
const API_DIR = process.env.API_DIR
  ? path.resolve(process.env.API_DIR)
  : fs.existsSync(path.join(ROOT_DIR, "api-build"))
    ? path.join(ROOT_DIR, "api-build")
    : path.join(ROOT_DIR, "api");
const PORT = process.env.PORT || 3000;
const MAX_BODY_BYTES = 6 * 1024 * 1024; // matches the largest upload we accept (base64 image)

// Same short-path rewrites as vercel.json, so both deployments expose the same URLs.
// Values are "route" or "route?extra=query" (merged into the request's query).
const API_REWRITES = {
  "/api/lead": "leads",
  "/api/avatar": "account?action=avatar",
};
for (const action of ["check-admin", "getorders", "sendorderdata", "syncjoins"]) {
  API_REWRITES[`/${action}`] = `admin?action=${action}`;
  API_REWRITES[`/api/${action}`] = `admin?action=${action}`;
}
for (const action of ["tracking-id", "alert-subscribe", "visit", "consent"]) {
  API_REWRITES[`/api/${action}`] = `site?action=${action}`;
}

function sendJson(res, status, data) {
  if (res.headersSent) return;
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

/** Reads the request body with a size cap; resolves to a Buffer, or null when too large. */
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        req.destroy();
        resolve(null);
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

// Lazy cache for API modules
const apiHandlers = new Map();

async function getApiHandler(endpointName) {
  if (apiHandlers.has(endpointName)) {
    return apiHandlers.get(endpointName);
  }
  const filePath = path.join(API_DIR, `${endpointName}.js`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  try {
    const mod = await import(pathToFileURL(filePath).href);
    const handler = mod.default || mod;
    apiHandlers.set(endpointName, handler);
    return handler;
  } catch (err) {
    console.error(`Failed to load API route ${endpointName}:`, err);
    return null;
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  // 1. Healthcheck endpoint
  if (pathname === "/api/health" || pathname === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "healthy", timestamp: new Date().toISOString(), uptime: process.uptime() }));
    return;
  }

  // 2. API Routes (/api/:route, plus the vercel.json short aliases)
  const rewritten = API_REWRITES[pathname];
  if (rewritten || pathname.startsWith("/api/")) {
    const [rewrittenRoute, rewrittenQuery] = (rewritten || "").split("?");
    for (const [k, v] of new URLSearchParams(rewrittenQuery || "")) url.searchParams.set(k, v);
    const routeName = rewrittenRoute || pathname.slice(5).replace(/\.js$/, "").replace(/\/+$/, "");
    // Only plain route names: "_"-prefixed files are shared helpers, never endpoints.
    const handler = /^[a-z][a-z0-9-]*$/i.test(routeName) ? await getApiHandler(routeName) : null;
    if (!handler) {
      sendJson(res, 404, { error: "Not found" });
      return;
    }

    // Express-like helpers that the Vercel-style handlers rely on.
    res.status = (code) => {
      res.statusCode = code;
      return res;
    };
    res.json = (data) => {
      if (!res.headersSent) res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(data));
      return res;
    };
    res.send = (data) => {
      res.end(data);
      return res;
    };
    req.query = Object.fromEntries(url.searchParams);

    if (req.method === "POST" || req.method === "PATCH" || req.method === "PUT") {
      const raw = await readBody(req).catch(() => null);
      if (raw === null) {
        sendJson(res, 413, { error: "Request body too large." });
        return;
      }
      const text = raw.toString("utf8");
      const isJson = (req.headers["content-type"] || "").includes("application/json");
      if (isJson && text) {
        try {
          req.body = JSON.parse(text);
        } catch {
          sendJson(res, 400, { error: "Invalid JSON body." });
          return;
        }
      } else {
        req.body = text || {};
      }
    }

    try {
      await handler(req, res);
    } catch (handlerErr) {
      console.error(`Error in /api/${routeName}:`, handlerErr);
      sendJson(res, 500, { error: "Internal Server Error" });
    }
    return;
  }

  // 3. Static Files (from /dist). Resolve and confirm the path stays inside dist/.
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    // malformed escape: serve the SPA shell below
  }
  let filePath = path.resolve(DIST_DIR, "." + path.posix.normalize(decoded));
  if (!filePath.startsWith(DIST_DIR + path.sep) && filePath !== DIST_DIR) {
    filePath = path.join(DIST_DIR, "index.html");
  }

  // Check if file exists, else fallback to index.html (SPA routing)
  let stats;
  try {
    stats = fs.statSync(filePath);
    if (stats.isDirectory()) {
      filePath = path.join(filePath, "index.html");
      stats = fs.statSync(filePath);
    }
  } catch {
    filePath = path.join(DIST_DIR, "index.html");
    try {
      stats = fs.statSync(filePath);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("404 Not Found - Build artifacts missing. Run 'pnpm run build' first.");
      return;
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";

  // Caching headers
  if (pathname.startsWith("/assets/")) {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  } else {
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  }

  res.writeHead(200, { "Content-Type": contentType });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`🚀 Production server running on http://0.0.0.0:${PORT}`);
});
