export const authApiBaseUrl = (
  process.env.AUTH_API_URL || "http://localhost:4000"
).replace(/\/+$/, "");

export const authApiUrl = (path) =>
  `${authApiBaseUrl}/api/v1/auth/${path}`;
