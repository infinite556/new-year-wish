const backendBaseUrl = (process.env.AUTH_API_URL || "http://localhost:4000").replace(/\/+$/, "");

export async function proxyBackend(request, path, init = {}) {
  const headers = new Headers(init.headers);
  const cookie = request.headers.get("cookie");
  if (cookie) headers.set("cookie", cookie);
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) headers.set("x-forwarded-for", forwardedFor);
  if (init.body) headers.set("content-type", "application/json");

  const upstream = await fetch(`${backendBaseUrl}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  const responseHeaders = new Headers({
    "content-type": upstream.headers.get("content-type") || "application/json",
    "cache-control": "no-store",
  });
  for (const cookie of upstream.headers.getSetCookie()) {
    responseHeaders.append("set-cookie", cookie);
  }
  const location = upstream.headers.get("location");
  if (location) responseHeaders.set("location", location);

  return new Response(await upstream.text(), {
    status: upstream.status,
    headers: responseHeaders,
  });
}
