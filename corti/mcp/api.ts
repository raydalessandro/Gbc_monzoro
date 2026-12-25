// mcp/api.ts — l'indirizzo a cui si collega Claude: a ogni richiesta fa il server, risponde e chiude. Non ricorda niente. Su Vercel è /api/mcp.

import type { IncomingMessage, ServerResponse } from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { creaServer } from "./server";

export default async function risponde(req: IncomingMessage & { body?: unknown }, res: ServerResponse): Promise<void> {
  const sicuro = /^(localhost|127\.)/.test(req.headers.host ?? "") ? "http" : "https";
  const base = process.env.CORTI_PAGINA ?? `${sicuro}://${req.headers.host}`;
  if (req.method === "GET") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ nome: "corti-monzoro", come: "aggiungi questo indirizzo come connettore personalizzato in Claude, poi chiedi di fare un corto a Monzoro" }, null, 2));
    return;
  }
  const server = creaServer(base);
  const trasporto = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  res.on("close", () => { void trasporto.close(); void server.close(); });
  try {
    await server.connect(trasporto);
    await trasporto.handleRequest(req, res, req.body);
  } catch (e) {
    if (res.headersSent) return;
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ jsonrpc: "2.0", error: { code: -32603, message: `errore interno: ${(e as Error).message}` }, id: null }));
  }
}
