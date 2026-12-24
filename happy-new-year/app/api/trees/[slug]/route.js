import { proxyBackend } from "@/app/__lib/backend-api";

export async function GET(request, { params }) {
  const { slug } = await params;
  return proxyBackend(
    request,
    `/api/v1/trees/${encodeURIComponent(slug)}`,
  );
}
