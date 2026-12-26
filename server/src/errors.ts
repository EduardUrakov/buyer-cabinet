export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const notFound = (number: string) =>
  new AppError(404, "NOT_FOUND", `Заявка ${number} не найдена`);

export const invoiceUnavailable = (number: string) =>
  new AppError(404, "NOT_FOUND", `Счёт для заявки ${number} недоступен`);

export const invalidScenario = (value: unknown) =>
  new AppError(
    400,
    "INVALID_SCENARIO",
    `Неизвестный сценарий: ${String(value)}`,
  );

export const invalidTransition = (from: string, to: string) =>
  new AppError(
    400,
    "INVALID_TRANSITION",
    `Переход ${from} → ${to} невозможен: сценарии меняются только вперёд по порядку (matching → quoted → paid → shipped)`,
  );
