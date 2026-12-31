export type ApiErrorCode =
  | "NETWORK"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "VALIDATION"
  | "CONFLICT"
  | "NOT_FOUND"
  | "UNKNOWN";

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;

  constructor(
    message: string,
    status = 0,
    code: ApiErrorCode = "UNKNOWN",
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export const AuthApiError = ApiError;

export function mapHttpStatus(status: number): ApiErrorCode {
  if (status === 0) return "NETWORK";
  if (status === 401) return "UNAUTHORIZED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "CONFLICT";
  if (status === 400 || status === 422) return "VALIDATION";
  return "UNKNOWN";
}

export function defaultMessageForStatus(status: number): string {
  if (status === 0) return "Servidor indisponível. Verifique sua conexão.";
  if (status === 401) return "Sessão inválida ou expirada.";
  if (status === 403) return "Permissão insuficiente.";
  if (status === 404) return "Registro não encontrado.";
  if (status === 409) {
    return "Conflito de concorrência. Atualize os dados e tente novamente.";
  }
  if (status === 429) return "Muitas tentativas. Aguarde um momento e tente novamente.";
  if (status >= 500) return "Erro interno do servidor. Tente novamente.";
  return "Não foi possível concluir a operação.";
}

export function messageFromBody(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const message = (body as { message?: string | string[] }).message;
  if (Array.isArray(message)) return message.join(", ");
  if (typeof message === "string" && message.trim()) return message;
  return fallback;
}
