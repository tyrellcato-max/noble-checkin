const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const PORT = Number(process.env.PORT || 4173);
const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, "data");
const DATA_FILE = path.join(DATA_DIR, "state.json");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
};

const initialState = {
  nobleShieldsProperties: null,
  nobleShieldsReports: [],
  nobleShieldsSchedules: [],
  nobleShieldsEmployees: null,
  nobleShieldsTimecards: [],
  nobleShieldsVisitors: [],
  nobleShieldsMessages: [],
  nobleShieldsPolicies: [],
  nobleShieldsScheduleTemplates: [],
};

async function readState() {
  try {
    return JSON.parse(await fs.readFile(DATA_FILE, "utf8"));
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(initialState, null, 2));
    return initialState;
  }
}

async function writeState(nextState) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(nextState, null, 2));
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function serveStatic(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const rawPath = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  const requestedPath = path.normalize(path.join(ROOT, rawPath));

  if (!requestedPath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    const content = await fs.readFile(requestedPath);
    res.writeHead(200, {
      "content-type": MIME_TYPES[path.extname(requestedPath)] || "application/octet-stream",
    });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.url === "/health" && req.method === "GET") {
      sendJson(res, 200, { ok: true, app: "noble-shields-portal" });
      return;
    }

    if (req.url === "/api/state" && req.method === "GET") {
      sendJson(res, 200, await readState());
      return;
    }

    if (req.url === "/api/state" && req.method === "PUT") {
      const body = JSON.parse(await readBody(req) || "{}");
      const current = await readState();
      const next = { ...current, ...body };
      await writeState(next);
      sendJson(res, 200, next);
      return;
    }

    await serveStatic(req, res);
  } catch (error) {
    sendJson(res, 500, { error: error.message });
  }
});

server.listen(PORT, () => {
  console.log(`Noble Shields app running at http://127.0.0.1:${PORT}`);
});
