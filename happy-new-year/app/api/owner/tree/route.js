import { proxyBackend } from "@/app/__lib/backend-api";

export async function GET(request) {
  return proxyBackend(request, "/api/v1/trees/me");
}

export async function POST(request) {
  return proxyBackend(request, "/api/v1/trees", {
    method: "POST",
    body: await request.text(),
  });
}
