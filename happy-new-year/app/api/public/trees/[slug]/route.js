import { proxyBackend } from "@/app/__lib/backend-api";

export async function GET(request, { params }) {
  const { slug } = await params;
  return proxyBackend(request, `/api/v1/public/trees/${encodeURIComponent(slug)}`);
}

export async function POST(request, { params }) {
  const { slug } = await params;
  return proxyBackend(request, `/api/v1/public/trees/${encodeURIComponent(slug)}/messages`, {
    method: "POST",
    body: await request.text(),
  });
}
