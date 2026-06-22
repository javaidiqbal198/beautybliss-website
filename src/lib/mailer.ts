import nodemailer, { Transporter } from 'nodemailer';
import ejs from 'ejs';
import path from 'path';
import { env } from '../config/env';
import { logger } from './logger';

/**
 * Email transport. When SMTP credentials are configured a real SMTP transport
 * is used; otherwise a "stream" transport logs rendered emails to the console
 * so the full notification flow works locally with zero external services.
 */
let transporter: Transporter;

function getTransporter(): Transporter {
  if (transporter) return transporter;

  if (env.smtp.host && env.smtp.user) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    });
    logger.info('Mailer: using SMTP transport', { host: env.smtp.host });
  } else {
    transporter = nodemailer.createTransport({ jsonTransport: true });
    logger.info('Mailer: using stub (console) transport — set SMTP_* to send real email');
  }
  return transporter;
}

const TEMPLATE_DIR = path.join(process.cwd(), 'views', 'emails');

export interface MailOptions {
  to: string;
  subject: string;
  template: string; // template name under views/emails (without extension)
  context?: Record<string, unknown>;
}

/** Render an EJS email template and send it. Never throws to the caller. */
export async function sendMail(options: MailOptions): Promise<void> {
  try {
    const html = await ejs.renderFile(
      path.join(TEMPLATE_DIR, `${options.template}.ejs`),
      { appName: env.appName, appUrl: env.appUrl, ...options.context },
      { async: true }
    );

    const info = await getTransporter().sendMail({
      from: env.smtp.from,
      to: options.to,
      subject: options.subject,
      html,
    });

    if ((info as { message?: string }).message) {
      // jsonTransport: log the rendered email so it is observable in dev/test
      logger.info(`Email (stub) → ${options.to}: ${options.subject}`);
    } else {
      logger.info(`Email sent → ${options.to}: ${options.subject}`);
    }
  } catch (err) {
    logger.error('Failed to send email', { error: (err as Error).message, to: options.to });
  }
}

export default { sendMail };
