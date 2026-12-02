import * as z from 'zod';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mockEnv = vi.hoisted(() => ({ EMAIL_REPLY_TO: undefined as string | undefined }));

vi.mock('../src/config/env', () => ({ env: mockEnv }));

afterEach(() => {
  mockEnv.EMAIL_REPLY_TO = undefined;
  vi.resetModules();
});

describe('default reply-to address', () => {
  it('is unset when EMAIL_REPLY_TO is not configured', async () => {
    const { EMAIL_REPLY_TO } = await import('../src/utils/constants');

    expect(EMAIL_REPLY_TO).toBeUndefined();
  });

  it('treats an empty EMAIL_REPLY_TO as unset', async () => {
    mockEnv.EMAIL_REPLY_TO = '';

    const { EMAIL_REPLY_TO } = await import('../src/utils/constants');

    expect(EMAIL_REPLY_TO).toBeUndefined();
  });

  it('comes from EMAIL_REPLY_TO and applies to templates without their own reply-to', async () => {
    mockEnv.EMAIL_REPLY_TO = 'Jextra School <help@example.com>';

    const { defineEmail } = await import('../src/send');
    const definition = defineEmail({
      id: 'welcome',
      subject: 'Welcome',
      schema: z.object({}),
      render: () => '<p>Welcome</p>'
    });

    expect(definition.template.replyTo).toBe('Jextra School <help@example.com>');
  });
});
