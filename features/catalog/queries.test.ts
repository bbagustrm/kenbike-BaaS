import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { getVariantAvailability } from "./queries";

// supabase-js calls the global fetch, so the real PostgREST client runs against this mock.
const fetchMock = vi.fn<typeof fetch>();

/** What Next.js rejects an aborted render's fetch with (AbortController.abort() without a reason). */
const abortError = () => new DOMException("This operation was aborted", "AbortError");

describe("getVariantAvailability", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("mengembalikan stok per varian", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        { variant_id: "v1", available: 3 },
        { variant_id: "v2", available: 0 },
      ]),
    );

    await expect(getVariantAvailability(["v1", "v2"])).resolves.toEqual({ v1: 3, v2: 0 });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("https://example.supabase.co/rest/v1/rpc/get_variant_availability");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ variant_ids: ["v1", "v2"] });
  });

  it("tanpa varian tidak memanggil RPC", async () => {
    await expect(getVariantAvailability([])).resolves.toEqual({});
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // KENBIKE-BAAS-4: Next skips errors named AbortError when reporting; a wrapped one reached Sentry.
  it("abort dari Next dilempar ulang apa adanya, tidak dibungkus jadi error biasa", async () => {
    const abort = abortError();
    fetchMock.mockRejectedValue(abort);

    await expect(getVariantAvailability(["v1"])).rejects.toBe(abort);
  });

  it("abort saat body respons sedang dibaca juga tetap AbortError", async () => {
    const abort = abortError();
    const body = new ReadableStream({ start: (controller) => controller.error(abort) });
    fetchMock.mockResolvedValue(new Response(body, { status: 200 }));

    await expect(getVariantAvailability(["v1"])).rejects.toBe(abort);
  });

  it("error dari RPC tetap dilempar sebagai kegagalan beserta penyebabnya", async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        { code: "42501", message: "permission denied for function get_variant_availability" },
        { status: 401 },
      ),
    );

    await expect(getVariantAvailability(["v1"])).rejects.toMatchObject({
      name: "Error",
      message: "getVariantAvailability: permission denied for function get_variant_availability",
      cause: { code: "42501" },
    });
  });

  it("gangguan jaringan dan timeout tetap dilempar sebagai kegagalan", async () => {
    const failures = [
      new TypeError("fetch failed"),
      new DOMException("The operation was aborted due to timeout", "TimeoutError"),
    ];
    for (const cause of failures) {
      fetchMock.mockRejectedValueOnce(cause);
      await expect(getVariantAvailability(["v1"])).rejects.toMatchObject({
        name: "Error",
        message: `getVariantAvailability: ${cause.message}`,
        cause,
      });
    }
  });
});
