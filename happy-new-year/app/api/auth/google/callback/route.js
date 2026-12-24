import { proxyBackend } from "@/app/__lib/backend-api";

export async function GET(request) {
  const query = new URL(request.url).search;
  return proxyBackend(request, `/api/v1/auth/google/callback${query}`, {
    redirect: "manual",
  });
}
