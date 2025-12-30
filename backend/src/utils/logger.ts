/**
 * Logger utility with colored, formatted output for development
 *
 * Usage examples:
 *
 * ```typescript
 * import { logger, logObject, logError } from './utils/logger';
 *
 * // Basic logging
 * logger.info('Server started');
 * logger.debug('Debug information');
 * logger.error('Something went wrong');
 *
 * // Log objects with indentation
 * logObject('User data', { id: 1, name: 'John' }, 'info');
 *
 * // Log errors
 * logError('Database connection', error);
 * ```
 */
import pino from 'pino';

const isDevelopment = process.env.NODE_ENV === 'development';

export const logger = pino({
  level: isDevelopment ? 'debug' : 'info',
  transport: isDevelopment
    ? {
        target: 'pino-pretty',
        options: {
          translateTime: 'HH:MM:ss',
          ignore: 'pid,hostname',
          colorize: true,
          singleLine: false,
          messageFormat: '{levelLabel} - {msg}',
          errorLikeObjectKeys: ['err', 'error'],
        },
      }
    : undefined,
});

/**
 * Logs an object with proper indentation and colors
 */
export function logObject(label: string, obj: unknown, level: 'info' | 'debug' | 'error' = 'info') {
  if (isDevelopment) {
    logger[level](`${label}:\n${JSON.stringify(obj, null, 2)}`);
  } else {
    logger[level]({ data: obj }, label);
  }
}

/**
 * Logs request details
 */
export function logRequest(method: string, url: string, body?: unknown) {
  if (isDevelopment) {
    logger.info(`\n📨 ${method} ${url}`);
    if (body) {
      logObject('Request Body', body, 'debug');
    }
  } else {
    logger.info({ method, url, body }, 'Request received');
  }
}

/**
 * Logs response details
 */
export function logResponse(method: string, url: string, statusCode: number, data?: unknown) {
  if (isDevelopment) {
    logger.info(`\n✅ ${method} ${url} - ${statusCode}`);
    if (data) {
      logObject('Response Data', data, 'debug');
    }
  } else {
    logger.info({ method, url, statusCode, data }, 'Response sent');
  }
}

/**
 * Logs errors with full details
 */
export function logError(context: string, error: unknown) {
  if (error instanceof Error) {
    logger.error({
      context,
      error: {
        message: error.message,
        stack: error.stack,
        name: error.name,
      },
    }, `❌ Error in ${context}`);
  } else {
    logger.error({ context, error }, `❌ Error in ${context}`);
  }
}
