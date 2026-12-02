import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const assets = new Map([
  ["/", ["index.html", "text/html"]],
  ["/users", ["users.html", "text/html"]],
  ["/users.js", ["dist/users.js", "text/javascript"]],
  ["/created", ["create.html", "text/html"]],
  ["/create.js", ["dist/create.js", "text/javascript"]],
  ["/app.js", ["dist/app.js", "text/javascript"]],
  ["/style.css", ["style.css", "text/css"]],
]);

createServer(async (request, response) => {
  const asset = assets.get(request.url);
  if (request.method === "GET" && asset) {
    const [file, type] = asset;
    try {
      const content = await readFile(new URL(file, import.meta.url));
      response
        .writeHead(200, { "content-type": `${type}; charset=utf-8` })
        .end(content);
    } catch {
      response.writeHead(500).end();
    }
    return;
  }

  if (request.method !== "POST" || request.url !== "/graphql") {
    response.writeHead(404).end();
    return;
  }

  try {
    const upstream = await fetch(`http://127.0.0.1:${process.env.API_PORT ?? 3000}/graphql`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: request,
      duplex: "half",
      signal: AbortSignal.timeout(30_000),
    });
    const body = Buffer.from(await upstream.arrayBuffer());
    response
      .writeHead(upstream.status, {
        "content-type":
          upstream.headers.get("content-type") ?? "application/json",
      })
      .end(body);
  } catch (error) {
    const timeout = error.name === "TimeoutError";
    response
      .writeHead(timeout ? 504 : 502, {
        "content-type": "application/json; charset=utf-8",
      })
      .end(
        JSON.stringify({
          errors: [
            {
              message: timeout
                ? "Бэкенд не ответил за 30 секунд."
                : "Проверьте, запущен ли GraphQL-бэкенд.",
            },
          ],
        })
      );
  }
}).listen(Number(process.env.FRONTEND_PORT ?? 5173), "127.0.0.1", function () {
  console.log(`GraphQL Lab → http://127.0.0.1:${this.address().port}`);
});
