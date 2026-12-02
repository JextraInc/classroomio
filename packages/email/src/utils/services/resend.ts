import type { TEmailData } from '@cio/utils/validation/mail';
import { env } from '../../config/env';
import { EMAIL_FROM } from '../constants';
import type { EmailResponse } from '../types';

const RESEND_EMAILS_URL = 'https://api.resend.com/emails';
const RESEND_TIMEOUT_MS = 15_000;
// Resend rejects any request that has no User-Agent header (HTTP 403).
const RESEND_USER_AGENT = 'classroomio-email';
const ICS_FILENAME = 'session.ics';

interface ResendAttachment {
  filename: string;
  content: string;
}

interface ResendErrorBody {
  message?: string;
}

/**
 * Deliver one email through Resend's HTTPS API (POST /emails).
 * Use it where outbound SMTP is blocked; it needs only `RESEND_API_KEY`.
 */
export async function sendWithResend(emailData: TEmailData): Promise<EmailResponse> {
  const { from, to, subject, content, replyTo, ics } = emailData;

  const attachments = buildAttachments(ics);
  const payload = {
    from: from ?? EMAIL_FROM,
    to: [to],
    subject,
    html: content,
    ...(replyTo ? { reply_to: replyTo } : {}),
    ...(attachments ? { attachments } : {})
  };
  const body = JSON.stringify(payload);
  const signal = AbortSignal.timeout(RESEND_TIMEOUT_MS);

  try {
    const response = await fetch(RESEND_EMAILS_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'User-Agent': RESEND_USER_AGENT
      },
      body,
      signal
    });
    const details = await readJsonBody(response);

    if (!response.ok) {
      const message = (details as ResendErrorBody | undefined)?.message ?? response.statusText;

      return {
        success: false,
        error: `Resend API error ${response.status}: ${message}`,
        details
      };
    }

    return {
      success: true,
      details
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
      details: error
    };
  }
}

function buildAttachments(ics?: string): ResendAttachment[] | undefined {
  if (!ics) return undefined;

  const icsBase64 = Buffer.from(ics).toString('base64');

  return [{ filename: ICS_FILENAME, content: icsBase64 }];
}

async function readJsonBody(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}
