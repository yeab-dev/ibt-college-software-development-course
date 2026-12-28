export const MAILER = Symbol('MAILER');

export interface SendMailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface MailerService {
  send(input: SendMailInput): Promise<void>;
}

/** Never write the whole address to a log line: mask the local part. */
export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return '***';
  return `${local.slice(0, 1)}***@${domain}`;
}
