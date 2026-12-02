import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockEnv = vi.hoisted(() => ({
  RESEND_API_KEY: 're_test_key',
  SMTP_SENDER: 'noreply@example.com'
}));

vi.mock('../src/config/env', () => ({ env: mockEnv }));

import { deliverEmail } from '../src/send';
import { sendWithResend } from '../src/utils/services/resend';

const fetchMock = vi.fn();

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

function sentRequest(): { url: string; init: RequestInit & { headers: Record<string, string> } } {
  const [url, init] = fetchMock.mock.calls[0];

  return { url, init };
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('sendWithResend', () => {
  it('posts the email to the Resend API with the API key and a User-Agent', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { id: 'email_123' }));

    const result = await sendWithResend({
      from: '"Jextra School (via ClassroomIO.com)" <noreply@example.com>',
      to: 'student@example.com',
      subject: 'Welcome',
      content: '<p>Hi</p>',
      replyTo: 'help@example.com'
    });

    expect(result).toEqual({ success: true, details: { id: 'email_123' } });

    const { url, init } = sentRequest();
    expect(url).toBe('https://api.resend.com/emails');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer re_test_key',
      'Content-Type': 'application/json'
    });
    expect(init.headers['User-Agent']).toBeTruthy();
    expect(JSON.parse(String(init.body))).toEqual({
      from: '"Jextra School (via ClassroomIO.com)" <noreply@example.com>',
      to: ['student@example.com'],
      subject: 'Welcome',
      html: '<p>Hi</p>',
      reply_to: 'help@example.com'
    });
  });

  it('uses the default sender and leaves out reply_to when none is given', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { id: 'email_124' }));

    await sendWithResend({ to: 'student@example.com', subject: 'Reset', content: '<p>Reset</p>' });

    const body = JSON.parse(String(sentRequest().init.body));
    expect(body.from).toBe('noreply@example.com');
    expect(body).not.toHaveProperty('reply_to');
    expect(body).not.toHaveProperty('attachments');
  });

  it('attaches a calendar invite as a base64 session.ics file', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { id: 'email_125' }));
    const ics = 'BEGIN:VCALENDAR\r\nMETHOD:PUBLISH\r\nEND:VCALENDAR';

    await sendWithResend({ to: 'student@example.com', subject: 'Live session', content: '<p>See you</p>', ics });

    const body = JSON.parse(String(sentRequest().init.body));
    expect(body.attachments).toEqual([{ filename: 'session.ics', content: Buffer.from(ics).toString('base64') }]);
  });

  it("reports Resend's error message when the API rejects the email", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(403, {
        statusCode: 403,
        name: 'validation_error',
        message: 'The example.com domain is not verified.'
      })
    );

    const result = await sendWithResend({ to: 'student@example.com', subject: 'Hi', content: '<p>Hi</p>' });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Resend API error 403: The example.com domain is not verified.');
  });

  it('falls back to the HTTP status text when the error body is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('upstream down', { status: 503, statusText: 'Service Unavailable' }));

    const result = await sendWithResend({ to: 'student@example.com', subject: 'Hi', content: '<p>Hi</p>' });

    expect(result).toMatchObject({ success: false, error: 'Resend API error 503: Service Unavailable' });
  });

  it('returns a failure instead of throwing when the request cannot be made', async () => {
    fetchMock.mockRejectedValue(new Error('getaddrinfo ENOTFOUND api.resend.com'));

    const result = await sendWithResend({ to: 'student@example.com', subject: 'Hi', content: '<p>Hi</p>' });

    expect(result).toMatchObject({ success: false, error: 'getaddrinfo ENOTFOUND api.resend.com' });
  });
});

describe('deliverEmail', () => {
  it('sends through Resend when RESEND_API_KEY is set', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { id: 'email_456' }));

    const results = await deliverEmail([{ to: 'student@example.com', subject: 'Hello', content: '<p>Hello</p>' }]);

    expect(results).toEqual([{ success: true, details: { id: 'email_456' } }]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sentRequest().url).toBe('https://api.resend.com/emails');
  });
});
