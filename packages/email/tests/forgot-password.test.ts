import { describe, expect, it } from 'vitest';

import { forgotPasswordEmail } from '../src/emails/forgot-password';

const { render } = forgotPasswordEmail.template;

describe('forgotPasswordEmail', () => {
  // Jextra: students get this email. Replies reach our inbox through EMAIL_REPLY_TO,
  // so nothing in it should send them to ClassroomIO.
  it('asks anyone who did not request the reset to reply, without sending them to ClassroomIO', () => {
    const rendered = render({
      name: 'Sam Student',
      email: 'sam@example.com',
      link: 'https://school.example.com/reset-password?token=abc123'
    });

    expect(rendered).toContain('reply to this email');
    expect(rendered).not.toMatch(/classroomio\.com|clsrio\.com/i);
  });
});
