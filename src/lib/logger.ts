import winston from 'winston';
import { env } from '../config/env';

const { combine, timestamp, printf, colorize, json, errors } = winston.format;

const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp: ts, stack, ...meta }) => {
    const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${ts} ${level}: ${stack || message}${extra}`;
  })
);

const prodFormat = combine(timestamp(), errors({ stack: true }), json());

/**
 * Structured application logger. JSON in production (machine-parseable),
 * human-friendly colourised output in development. Silent during tests.
 */
export const logger = winston.createLogger({
  level: env.logLevel,
  silent: env.isTest,
  format: env.isProd ? prodFormat : devFormat,
  transports: [new winston.transports.Console()],
});

export default logger;
