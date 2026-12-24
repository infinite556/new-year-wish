import { proxyBackend } from "@/app/__lib/backend-api";

export async function POST(request) {
  return proxyBackend(request, "/api/v1/auth/logout", { method: "POST" });
}
