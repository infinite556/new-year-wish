import { proxyBackend } from "@/app/__lib/backend-api";

export async function GET(request) {
  return proxyBackend(request, "/api/v1/messages/me/count");
}
