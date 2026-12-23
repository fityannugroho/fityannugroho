import { describe, expect, it, vi } from "vitest";
import { proxyFormSubmission } from "@/lib/form-submissions";

const cmsEndpoint = "https://fityannugroho-cms.vercel.app/api/form-submissions";

function jsonRequest(
  body: BodyInit,
  headers: HeadersInit = { "Content-Type": "application/json" },
  url = "https://site.example/api/form-submissions",
): Request {
  return new Request(url, { method: "POST", body, headers });
}

describe("proxyFormSubmission", () => {
  it("forwards JSON body to fixed CMS endpoint and preserves pass-through with no-store", async () => {
    const body = JSON.stringify({
      form: "form_1",
      submissionData: [{ field: "email", value: "ada@example.com" }],
      turnstileToken: "turnstile-token",
    });
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "submission_1" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const response = await proxyFormSubmission(jsonRequest(body), fetcher);

    const [url, options] = fetcher.mock.calls[0] ?? [];
    expect(url?.toString()).toBe(cmsEndpoint);
    expect(options).toEqual({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    expect(response.status).toBe(201);
    expect(response.headers.get("Content-Type")).toBe("application/json");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ id: "submission_1" });
  });

  it("preserves CMS error status/body and sets no-store", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response('{"errors":[{"message":"invalid field"}]}', {
        status: 422,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const response = await proxyFormSubmission(
      jsonRequest(JSON.stringify({ form: "bad", submissionData: [] })),
      fetcher,
    );

    expect(response.status).toBe(422);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.text()).toBe(
      '{"errors":[{"message":"invalid field"}]}',
    );
  });

  it("rejects non-JSON content type with 415 and no-store", async () => {
    const fetcher = vi.fn();
    const response = await proxyFormSubmission(
      jsonRequest(JSON.stringify({ form: "x", submissionData: [] }), {
        "Content-Type": "text/plain",
      }),
      fetcher,
    );

    expect(response.status).toBe(415);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({
      errors: [{ message: "general:formSubmitFailed" }],
    });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects cross-origin Origin and non-same-origin Sec-Fetch-Site with 403", async () => {
    const fetcher = vi.fn();
    const body = JSON.stringify({ form: "x", submissionData: [] });

    const originResponse = await proxyFormSubmission(
      jsonRequest(body, {
        "Content-Type": "application/json",
        Origin: "https://evil.example",
      }),
      fetcher,
    );
    expect(originResponse.status).toBe(403);
    expect(originResponse.headers.get("Cache-Control")).toBe("no-store");

    const secFetchResponse = await proxyFormSubmission(
      jsonRequest(body, {
        "Content-Type": "application/json",
        "Sec-Fetch-Site": "cross-site",
      }),
      fetcher,
    );
    expect(secFetchResponse.status).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("allows same-origin Origin and Sec-Fetch-Site same-origin", async () => {
    const body = JSON.stringify({ form: "x", submissionData: [] });
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const response = await proxyFormSubmission(
      jsonRequest(body, {
        "Content-Type": "application/json; charset=utf-8",
        Origin: "https://site.example",
        "Sec-Fetch-Site": "same-origin",
      }),
      fetcher,
    );

    expect(response.status).toBe(200);
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it("rejects oversized body by Content-Length with 413", async () => {
    const fetcher = vi.fn();
    const response = await proxyFormSubmission(
      jsonRequest("{}", {
        "Content-Type": "application/json",
        "Content-Length": String(1024 * 1024 + 1),
      }),
      fetcher,
    );

    expect(response.status).toBe(413);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects oversized chunked body with no Content-Length with 413", async () => {
    const fetcher = vi.fn();
    const chunk = new Uint8Array(256 * 1024).fill(97);
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 0; i < 5; i++) {
          controller.enqueue(chunk);
        }
        controller.close();
      },
    });

    const request = new Request("https://site.example/api/form-submissions", {
      method: "POST",
      body: stream,
      duplex: "half",
      headers: { "Content-Type": "application/json" },
    } as RequestInit & { duplex: "half" });

    const response = await proxyFormSubmission(request, fetcher);

    expect(response.status).toBe(413);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON without calling the CMS and sets no-store", async () => {
    const fetcher = vi.fn();
    const response = await proxyFormSubmission(
      jsonRequest("{invalid"),
      fetcher,
    );

    expect(response.status).toBe(400);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({
      errors: [{ message: "general:formSubmitFailed" }],
    });
    expect(fetcher).not.toHaveBeenCalled();
  });
});
