import { PUBLIC_PAYLOAD_CMS_URL } from "astro:env/client";

const MAX_BODY_BYTES = 1024 * 1024;
const ERROR_MESSAGE = "general:formSubmitFailed";

function errorResponse(status: number): Response {
  return Response.json(
    { errors: [{ message: ERROR_MESSAGE }] },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function hasJsonContentType(request: Request): boolean {
  const contentType = request.headers.get("content-type");
  if (!contentType) {
    return false;
  }

  const mediaType = contentType.split(";", 1)[0]?.trim().toLowerCase();
  return mediaType === "application/json";
}

function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return false;
      }
    } catch {
      return false;
    }
  }

  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite.toLowerCase() !== "same-origin") {
    return false;
  }

  return true;
}

async function readBodyWithLimit(request: Request): Promise<string | null> {
  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    const parsed = Number(contentLength);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > MAX_BODY_BYTES) {
      return null;
    }
  }

  if (!request.body) {
    const body = await request.text();
    return new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES
      ? null
      : body;
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let body = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }

    body += decoder.decode(value, { stream: true });
  }

  body += decoder.decode();
  return body;
}

export async function proxyFormSubmission(
  request: Request,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  if (!hasJsonContentType(request)) {
    return errorResponse(415);
  }

  if (!isAllowedOrigin(request)) {
    return errorResponse(403);
  }

  const body = await readBodyWithLimit(request);
  if (body === null) {
    return errorResponse(413);
  }

  try {
    JSON.parse(body);
  } catch {
    return errorResponse(400);
  }

  try {
    const endpoint = new URL("/api/form-submissions", PUBLIC_PAYLOAD_CMS_URL);
    const upstream = await fetcher(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });

    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type":
          upstream.headers.get("Content-Type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return errorResponse(502);
  }
}
