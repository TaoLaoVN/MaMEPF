/** Validation failure returned to the UI as an ApiError. */
export class CalcError extends Error {
  status: number;
  constructor(message: string, status = 422) {
    super(message);
    this.name = "CalcError";
    this.status = status;
  }
}
