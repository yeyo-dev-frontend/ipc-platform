import { spawn, spawnSync } from "node:child_process";
import { createReadStream, existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const frontendDist = path.join(rootDir, "frontend", "dist");
const adminDist = path.join(rootDir, "admin", "dist");
const backendDir = path.join(rootDir, "backend");

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

const STATIC_ASSET_EXTENSIONS = new Set([
  ".css",
  ".gif",
  ".ico",
  ".jpeg",
  ".jpg",
  ".js",
  ".json",
  ".map",
  ".mjs",
  ".pdf",
  ".png",
  ".svg",
  ".ttf",
  ".txt",
  ".webmanifest",
  ".webp",
  ".woff",
  ".woff2",
  ".xml",
]);

function printUsage() {
  console.log(`Uso:
  pnpm demo           Inicia el sitio público, /admin y el backend tras un túnel HTTPS temporal de Cloudflare.
  pnpm demo:build     Recompila frontend y admin antes de abrir el túnel temporal.
  pnpm demo -- --local  Inicia el servidor unificado solo en local (sin túnel público).

Variables opcionales:
  DEMO_PORT=4173            Puerto local preferido del servidor unificado.
  DEMO_BACKEND_PORT=3099    Puerto local preferido del backend.
  CLOUDFLARED_BIN           Ruta manual al binario de cloudflared.
  CLOUDFLARED_PROTOCOL      Protocolo para cloudflared (por ejemplo http2 si el Wi-Fi bloquea QUIC).`);
}

function ensureDistBuilt(forceBuild) {
  const frontendReady = existsSync(path.join(frontendDist, "index.html"));
  const adminReady = existsSync(path.join(adminDist, "index.html"));
  if (!forceBuild && frontendReady && adminReady) return;
  console.log("Compilando sitio público y panel administrativo (pnpm build)...");
  const build = spawnSync("pnpm", ["run", "build"], {
    cwd: rootDir,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (build.status !== 0) {
    throw new Error("Falló la compilación de frontend/admin. Revisa los errores anteriores.");
  }
}

function resolveCloudflared() {
  const candidates = [
    process.env.CLOUDFLARED_BIN,
    "cloudflared",
    path.join(os.homedir(), ".local", "bin", "cloudflared"),
  ].filter(Boolean);

  for (const candidate of candidates) {
    const check = spawnSync(candidate, ["--version"], { stdio: "ignore" });
    if (check.status === 0) return candidate;
  }

  throw new Error(
    "No se encontró 'cloudflared'. Instálalo en WSL con:\n" +
      '  mkdir -p ~/.local/bin && curl -fsSL "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64" -o ~/.local/bin/cloudflared && chmod +x ~/.local/bin/cloudflared',
  );
}

function canListen(port) {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once("error", () => resolve(false));
    tester.once("listening", () => {
      tester.close(() => resolve(true));
    });
    tester.listen(port, "127.0.0.1");
  });
}

async function findAvailablePort(startPort, maxTries = 30) {
  for (let offset = 0; offset < maxTries; offset++) {
    const port = startPort + offset;
    if (await canListen(port)) return port;
  }
  throw new Error(`No se encontró un puerto libre desde ${startPort}.`);
}

function resolveWithin(baseDir, relativePath) {
  const resolved = path.resolve(baseDir, relativePath);
  const relative = path.relative(baseDir, resolved);
  if (relative.startsWith("..") || path.isAbsolute(relative)) return null;
  return resolved;
}

async function getFileStats(filePath) {
  if (!filePath) return null;
  try {
    const info = await stat(filePath);
    return info.isFile() ? info : null;
  } catch {
    return null;
  }
}

function sendStaticFile(req, res, filePath, info, { status = 200, immutable = false, noIndex = false } = {}) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? "application/octet-stream";
  const cacheControl =
    ext === ".html"
      ? "no-cache"
      : immutable
        ? "public, max-age=31536000, immutable"
        : "public, max-age=3600";

  const headers = {
    "Content-Type": contentType,
    "Content-Length": info.size,
    "Cache-Control": cacheControl,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };
  if (noIndex) headers["X-Robots-Tag"] = "noindex, nofollow";

  res.writeHead(status, headers);
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  const stream = createReadStream(filePath);
  stream.on("error", () => {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
  stream.pipe(res);
}

function proxyToBackend(req, res, backendPort) {
  if (!backendPort) {
    res.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
    res.end(
      JSON.stringify({
        error: { code: "BACKEND_STARTING", message: "El servidor todavía está iniciando." },
      }),
    );
    return;
  }

  const headers = { ...req.headers };
  headers.host = `127.0.0.1:${backendPort}`;
  delete headers.connection;
  if (!headers["x-forwarded-for"]) {
    const cfIp = headers["cf-connecting-ip"];
    const remote = req.socket.remoteAddress;
    const forwarded = cfIp || remote;
    if (forwarded) headers["x-forwarded-for"] = forwarded;
  }

  const proxyReq = http.request(
    {
      hostname: "127.0.0.1",
      port: backendPort,
      method: req.method,
      path: req.url,
      headers,
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode ?? 502, proxyRes.headers);
      proxyRes.pipe(res);
    },
  );

  proxyReq.on("error", () => {
    if (!res.headersSent) {
      res.writeHead(502, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          error: { code: "BAD_GATEWAY", message: "No se pudo conectar con el backend local." },
        }),
      );
    } else {
      res.end();
    }
  });

  req.on("aborted", () => proxyReq.destroy());
  req.pipe(proxyReq);
}

function createGatewayServer({ getBackendPort, noIndexAll }) {
  return http.createServer(async (req, res) => {
    let url;
    try {
      url = new URL(req.url ?? "/", "http://127.0.0.1");
    } catch {
      res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Solicitud inválida.");
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Ruta inválida.");
      return;
    }

    if (pathname.includes("\0")) {
      res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Ruta inválida.");
      return;
    }

    if (
      pathname === "/api" ||
      pathname.startsWith("/api/") ||
      pathname === "/contact" ||
      pathname.startsWith("/contact/")
    ) {
      proxyToBackend(req, res, getBackendPort());
      return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Método no permitido.");
      return;
    }

    if (pathname === "/admin") {
      res.writeHead(307, { Location: `/admin/${url.search}` });
      res.end();
      return;
    }

    if (pathname.startsWith("/admin/")) {
      const relative = pathname.slice("/admin/".length);
      if (relative) {
        const candidate = resolveWithin(adminDist, relative);
        const info = await getFileStats(candidate);
        if (info) {
          sendStaticFile(req, res, candidate, info, {
            immutable: relative.startsWith("assets/"),
            noIndex: true,
          });
          return;
        }
        const ext = path.extname(relative).toLowerCase();
        if (relative.startsWith("assets/") || STATIC_ASSET_EXTENSIONS.has(ext)) {
          res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("Recurso no encontrado.");
          return;
        }
      }

      const adminIndex = path.join(adminDist, "index.html");
      const indexInfo = await getFileStats(adminIndex);
      if (!indexInfo) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Falta compilar el panel administrativo.");
        return;
      }
      sendStaticFile(req, res, adminIndex, indexInfo, { noIndex: true });
      return;
    }

    const trimmed = pathname.replace(/^\/+/, "").replace(/\/+$/, "");

    if (!trimmed) {
      const indexPath = path.join(frontendDist, "index.html");
      const info = await getFileStats(indexPath);
      if (info) {
        sendStaticFile(req, res, indexPath, info, { noIndex: noIndexAll });
        return;
      }
    } else {
      const exactPath = resolveWithin(frontendDist, trimmed);
      const exactInfo = await getFileStats(exactPath);
      if (exactInfo) {
        sendStaticFile(req, res, exactPath, exactInfo, {
          immutable: trimmed.startsWith("assets/"),
          noIndex: noIndexAll && path.extname(exactPath).toLowerCase() === ".html",
        });
        return;
      }

      const htmlPath = resolveWithin(frontendDist, `${trimmed}.html`);
      const htmlInfo = await getFileStats(htmlPath);
      if (htmlInfo) {
        sendStaticFile(req, res, htmlPath, htmlInfo, { noIndex: noIndexAll });
        return;
      }

      const nestedIndex = resolveWithin(frontendDist, path.join(trimmed, "index.html"));
      const nestedInfo = await getFileStats(nestedIndex);
      if (nestedInfo) {
        sendStaticFile(req, res, nestedIndex, nestedInfo, { noIndex: noIndexAll });
        return;
      }

      if (trimmed.startsWith("assets/")) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Recurso no encontrado.");
        return;
      }
    }

    const notFoundPath = path.join(frontendDist, "404.html");
    const notFoundInfo = await getFileStats(notFoundPath);
    if (notFoundInfo) {
      sendStaticFile(req, res, notFoundPath, notFoundInfo, { status: 404, noIndex: true });
      return;
    }

    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Página no encontrada.");
  });
}

function startCloudflared(binary, gatewayPort) {
  const args = ["tunnel", "--no-autoupdate", "--url", `http://127.0.0.1:${gatewayPort}`];
  if (process.env.CLOUDFLARED_PROTOCOL) {
    args.push("--protocol", process.env.CLOUDFLARED_PROTOCOL);
  }

  const child = spawn(binary, args, { stdio: ["ignore", "pipe", "pipe"] });
  const recentLogs = [];

  let resolveUrl;
  let rejectUrl;
  const urlPromise = new Promise((resolve, reject) => {
    resolveUrl = resolve;
    rejectUrl = reject;
  });

  let resolveRegistered;
  let registered = false;
  const registeredPromise = new Promise((resolve) => {
    resolveRegistered = resolve;
  });

  let foundUrl = null;
  const urlTimer = setTimeout(() => {
    if (!foundUrl) {
      rejectUrl(
        new Error(
          "Cloudflare Tunnel tardó demasiado en entregar un enlace temporal.\n" +
            recentLogs.slice(-8).join("\n"),
        ),
      );
    }
  }, 30000);

  const handleChunk = (chunk) => {
    const text = chunk.toString("utf8");
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      recentLogs.push(trimmed);
      if (recentLogs.length > 30) recentLogs.shift();

      if (!foundUrl) {
        const match = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/i.exec(trimmed);
        if (match) {
          foundUrl = match[0];
          clearTimeout(urlTimer);
          resolveUrl(foundUrl);
        }
      }
      if (!registered && /Registered tunnel connection/i.test(trimmed)) {
        registered = true;
        resolveRegistered(true);
      }
    }
  };

  child.stdout.on("data", handleChunk);
  child.stderr.on("data", handleChunk);
  child.once("error", (error) => {
    clearTimeout(urlTimer);
    if (!foundUrl) rejectUrl(error);
    if (!registered) resolveRegistered(false);
  });
  child.once("exit", (code) => {
    clearTimeout(urlTimer);
    if (!foundUrl) {
      rejectUrl(
        new Error(
          `cloudflared se cerró antes de crear el túnel (código ${code}).\n` +
            recentLogs.slice(-8).join("\n"),
        ),
      );
    }
    if (!registered) resolveRegistered(false);
  });

  const waitRegistered = (timeoutMs = 15000) =>
    Promise.race([
      registeredPromise,
      new Promise((resolve) => setTimeout(() => resolve(false), timeoutMs)),
    ]);

  return { child, urlPromise, waitRegistered, recentLogs };
}

function checkHealth(backendPort) {
  return new Promise((resolve) => {
    const req = http.get(
      { hostname: "127.0.0.1", port: backendPort, path: "/api/v1/health", timeout: 2000 },
      (res) => {
        res.resume();
        resolve(res.statusCode === 200);
      },
    );
    req.on("error", () => resolve(false));
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function startBackend({ backendPort, origin, production }) {
  const child = spawn(process.execPath, ["src/index.js"], {
    cwd: backendDir,
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      NODE_ENV: production ? "production" : "development",
      HOST: "127.0.0.1",
      PORT: String(backendPort),
      ADMIN_ORIGIN: origin,
      TRUST_PROXY: "127.0.0.1,::1",
    },
  });

  const recentLogs = [];
  let exitedEarly = null;

  const collect = (chunk) => {
    const text = chunk.toString("utf8");
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      recentLogs.push(trimmed);
      if (recentLogs.length > 30) recentLogs.shift();
    }
  };
  child.stdout.on("data", collect);
  child.stderr.on("data", collect);
  child.once("exit", (code, signal) => {
    exitedEarly = { code, signal };
  });

  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    if (exitedEarly) {
      const joined = recentLogs.join("\n");
      const pgHint = /ECONNREFUSED|5432|connect/i.test(joined)
        ? "\nSugerencia: parece que PostgreSQL no está iniciado. En WSL ejecútalo con:\n  sudo service postgresql start"
        : "";
      throw new Error(
        `El backend se detuvo al iniciar (código ${exitedEarly.code ?? exitedEarly.signal}).\n${joined}${pgHint}`,
      );
    }
    if (await checkHealth(backendPort)) return { child, recentLogs };
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  child.kill("SIGTERM");
  throw new Error(
    "El backend no respondió a tiempo en /api/v1/health.\n" + recentLogs.slice(-10).join("\n"),
  );
}

async function waitPublicReady(publicOrigin, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${publicOrigin}/api/v1/health`, {
        signal: AbortSignal.timeout(3000),
      });
      if (response.ok) return true;
    } catch {
      // El subdominio temporal puede tardar unos segundos en propagarse por DNS.
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return false;
}

function stopChild(child, timeoutMs = 4000) {
  if (!child || child.exitCode !== null || child.signalCode !== null) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      try {
        child.kill("SIGKILL");
      } catch {
        // El proceso ya terminó.
      }
      resolve();
    }, timeoutMs);
    child.once("exit", () => {
      clearTimeout(timer);
      resolve();
    });
    try {
      child.kill("SIGTERM");
    } catch {
      clearTimeout(timer);
      resolve();
    }
  });
}

async function main() {
  const args = new Set(process.argv.slice(2));
  if (args.has("--help") || args.has("-h")) {
    printUsage();
    return;
  }

  const localOnly = args.has("--local");
  const forceBuild = args.has("--build");

  ensureDistBuilt(forceBuild);
  const cloudflaredBin = localOnly ? null : resolveCloudflared();

  const preferredGateway = Number(process.env.DEMO_PORT) || 4173;
  const preferredBackend = Number(process.env.DEMO_BACKEND_PORT) || 3099;
  const gatewayPort = await findAvailablePort(preferredGateway);
  const backendPort = await findAvailablePort(
    preferredBackend === gatewayPort ? preferredBackend + 1 : preferredBackend,
  );

  let activeBackendPort = null;
  let backendChild = null;
  let tunnelChild = null;
  let shuttingDown = false;
  let publicReady = localOnly;

  const gateway = createGatewayServer({
    getBackendPort: () => activeBackendPort,
    noIndexAll: !localOnly,
  });

  const shutdown = async (exitCode = 0, reason = null) => {
    if (shuttingDown) return;
    shuttingDown = true;
    const forceTimer = setTimeout(() => process.exit(exitCode), 6000);
    forceTimer.unref();
    if (reason) console.error(`\n${reason}`);
    console.log("\nCerrando servidor y túnel temporal...");
    await Promise.all([stopChild(tunnelChild, 3000), stopChild(backendChild, 5000)]);
    await new Promise((resolve) => {
      gateway.close(() => resolve());
      gateway.closeAllConnections();
    });
    console.log(
      localOnly
        ? "Servidor local detenido."
        : "Túnel cerrado. El enlace temporal dejó de funcionar.",
    );
    process.exit(exitCode);
  };

  process.once("SIGINT", () => void shutdown(0));
  process.once("SIGTERM", () => void shutdown(0));

  await new Promise((resolve, reject) => {
    gateway.once("error", reject);
    gateway.listen(gatewayPort, "127.0.0.1", resolve);
  });

  try {
    let publicOrigin = `http://127.0.0.1:${gatewayPort}`;
    let tunnel = null;

    if (!localOnly) {
      console.log("Abriendo túnel HTTPS temporal con Cloudflare...");
      tunnel = startCloudflared(cloudflaredBin, gatewayPort);
      tunnelChild = tunnel.child;
      publicOrigin = await tunnel.urlPromise;
      console.log(`Enlace asignado: ${publicOrigin}`);
    }

    console.log("Iniciando backend con PostgreSQL...");
    const backend = await startBackend({
      backendPort,
      origin: publicOrigin,
      production: !localOnly,
    });
    backendChild = backend.child;
    activeBackendPort = backendPort;

    if (tunnel) {
      console.log("Esperando confirmación de conexión y DNS del túnel...");
      await tunnel.waitRegistered(15000);
      publicReady = await waitPublicReady(publicOrigin, 15000);
    }

    backendChild.once("exit", (code, signal) => {
      if (!shuttingDown) {
        void shutdown(1, `El backend se cerró inesperadamente (${code ?? signal}).`);
      }
    });
    if (tunnelChild) {
      tunnelChild.once("exit", (code, signal) => {
        if (!shuttingDown) {
          void shutdown(1, `El túnel de Cloudflare se cerró inesperadamente (${code ?? signal}).`);
        }
      });
    }

    console.log("\n============================================================");
    console.log("  IPC Platform listo para la presentación");
    console.log("============================================================");
    console.log(`  Web pública:  ${publicOrigin}`);
    console.log(`  Panel admin:  ${publicOrigin}/admin/`);
    if (!localOnly) {
      console.log(`  Acceso local: http://127.0.0.1:${gatewayPort}`);
    }
    console.log("------------------------------------------------------------");
    console.log("  Pulsa Ctrl+C cuando termines para apagar todo y desactivar el enlace.");
    console.log("============================================================\n");
    if (!publicReady) {
      console.warn(
        "AVISO: el enlace público todavía no responde (Cloudflare aún no lo activa o falla su DNS).\n" +
          "  El sitio local funciona. Espera sin reiniciar: se avisará aquí cuando el enlace abra.\n" +
          "  Si en unos minutos no abre, prueba más tarde o con CLOUDFLARED_PROTOCOL=http2.\n",
      );
      void waitPublicReady(publicOrigin, 10 * 60 * 1000).then((ready) => {
        if (shuttingDown) return;
        console.log(
          ready
            ? `Enlace público activo: ${publicOrigin}`
            : "El enlace público sigue sin responder tras 10 minutos. Reinicia el demo más tarde.",
        );
      });
    }
  } catch (error) {
    console.error(`\nError al iniciar la demostración:\n${error.message}`);
    await shutdown(1);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
