// Error definitions

export enum ErrorCode {
  INVALID_INPUT = 'INVALID_INPUT',
  INVALID_KEY = 'INVALID_KEY',
  INVALID_FORMAT = 'INVALID_FORMAT',
  UNSUPPORTED_RUNTIME = 'UNSUPPORTED_RUNTIME',
  UNSUPPORTED_ALGORITHM = 'UNSUPPORTED_ALGORITHM',
  LIMIT_EXCEEDED = 'LIMIT_EXCEEDED',
  AUTHENTICATION_FAILED = 'AUTHENTICATION_FAILED',
  CRYPTO_FAILED = 'CRYPTO_FAILED',
  MIGRATION_FAILED = 'MIGRATION_FAILED',
}

export class QError extends Error {
  public readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string, cause?: Error) {
    super(message, { cause });
    this.name = 'QError';
    this.code = code;
    Object.setPrototypeOf(this, QError.prototype);
  }

  static invalidInput(message: string, cause?: Error): QError {
    return new QError(ErrorCode.INVALID_INPUT, message, cause);
  }

  static invalidKey(message: string, cause?: Error): QError {
    return new QError(ErrorCode.INVALID_KEY, message, cause);
  }

  static invalidFormat(message: string, cause?: Error): QError {
    return new QError(ErrorCode.INVALID_FORMAT, message, cause);
  }

  static unsupportedRuntime(message: string, cause?: Error): QError {
    return new QError(ErrorCode.UNSUPPORTED_RUNTIME, message, cause);
  }

  static unsupportedAlgorithm(message: string, cause?: Error): QError {
    return new QError(ErrorCode.UNSUPPORTED_ALGORITHM, message, cause);
  }

  static limitExceeded(message: string, cause?: Error): QError {
    return new QError(ErrorCode.LIMIT_EXCEEDED, message, cause);
  }

  static authenticationFailed(message: string, cause?: Error): QError {
    return new QError(ErrorCode.AUTHENTICATION_FAILED, message, cause);
  }

  static cryptoFailed(message: string, cause?: Error): QError {
    return new QError(ErrorCode.CRYPTO_FAILED, message, cause);
  }

  static migrationFailed(message: string, cause?: Error): QError {
    return new QError(ErrorCode.MIGRATION_FAILED, message, cause);
  }
}

export function assertValidCode(code: string): asserts code is ErrorCode {
  if (!Object.values(ErrorCode).includes(code as ErrorCode)) {
    throw new QError(ErrorCode.CRYPTO_FAILED, `Invalid error code: ${code}`);
  }
}
