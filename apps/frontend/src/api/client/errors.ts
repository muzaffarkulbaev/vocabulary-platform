export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  requestId?: string;
}

export class ApiError extends Error {
  readonly status?: number;
  readonly code: string;
  readonly details: Record<string, unknown>;
  readonly requestId?: string;

  constructor(payload: ApiErrorPayload, status?: number) {
    super(payload.message);
    this.status = status;
    this.code = payload.code;
    this.details = payload.details ?? {};
    this.requestId = payload.requestId;
  }
}

export function toUserMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'EMAIL_DELIVERY_FAILED') {
      return 'Не удалось отправить код подтверждения. Повторите попытку через минуту.';
    }
    if (error.status === 401) return 'Сессия истекла. Войдите заново.';
    if (error.status === 403) return 'Недостаточно прав для этого действия.';
    if (error.status === 404) return 'Данные не найдены или больше недоступны.';
    if (error.status === 409) return error.message || 'Конфликт данных.';
    if (error.status === 429) return 'Слишком много запросов. Попробуйте позже.';
    return error.message;
  }
  return 'Не удалось выполнить запрос. Проверьте сеть и повторите.';
}
