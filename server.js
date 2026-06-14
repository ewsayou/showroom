const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3456;
const ROOT = path.resolve(__dirname);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function safePath(url) {
  let reqPath = url.split("?")[0];
  if (reqPath === "/") reqPath = "/index.html";
  // Normalize and resolve, then verify it stays within ROOT
  const resolved = path.resolve(ROOT, "." + reqPath);
  if (!resolved.startsWith(ROOT + path.sep) && resolved !== ROOT) {
    return null;
  }
  return resolved;
}

function handleRequest(req, res) {
  const filePath = safePath(req.url);
  if (!filePath) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  const ext = path.extname(filePath);
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(data);
  });
}

// Vercel serverless export
module.exports = (req, res) => handleRequest(req, res);

// Standalone mode
if (require.main === module) {
  http.createServer(handleRequest).listen(PORT, () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}
