import { afterEach, describe, expect, it, vi } from "vitest";
import { apiJson, clearAccessToken, setAccessToken } from "./client";
import { ApiError } from "./errors";

afterEach(() => {
  vi.unstubAllGlobals();
  clearAccessToken();
});

describe("apiJson", () => {
  it("anexa Bearer e devolve JSON", async () => {
    setAccessToken("token-1");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await apiJson<{ ok: boolean }>("/health");
    expect(result.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalled();
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    const headers = new Headers(init.headers);
    expect(headers.get("Authorization")).toBe("Bearer token-1");
    expect(init.credentials).toBe("include");
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("não trata cancelamento do chamador como indisponibilidade", async () => {
    const controller = new AbortController();
    controller.abort();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() => {
        const err = new Error("aborted");
        err.name = "AbortError";
        return Promise.reject(err);
      }),
    );
    await expect(
      apiJson("/products", { signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
  });

  it("mapeia erro de rede", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("failed")),
    );
    await expect(apiJson("/products")).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
      code: "NETWORK",
    } satisfies Partial<ApiError>);
  });

  it("propaga mensagem de SKU duplicado", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          message: "Já existe um produto com este SKU.",
        }),
      }),
    );
    await expect(apiJson("/products")).rejects.toMatchObject({
      message: "Já existe um produto com este SKU.",
      status: 400,
    });
  });
});
