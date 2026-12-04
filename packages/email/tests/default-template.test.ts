import { describe, expect, it } from 'vitest';

import { getDefaultTemplate } from '../src/templates';

describe('getDefaultTemplate', () => {
  it('uses system-owned English footer copy by default', () => {
    const rendered = getDefaultTemplate('<p>System email</p>');

    expect(rendered).toContain('All rights reserved.');
    expect(rendered).toContain('Website');
  });

  it('accepts localized footer copy for student emails', () => {
    const rendered = getDefaultTemplate('<p>Courriel étudiant</p>', undefined, 'fr', {
      rightsReserved: 'Tous droits réservés.',
      website: 'Site web',
      terms: 'Conditions',
      privacy: 'Confidentialité'
    });

    expect(rendered).toContain('Tous droits réservés.');
    expect(rendered).toContain('Site web');
  });

  // Jextra: our emails point at Jextra, whose privacy policy covers the course, never at ClassroomIO.
  it('links the footer to Jextra and its privacy policy', () => {
    const rendered = getDefaultTemplate('<p>System email</p>');

    expect(rendered).toContain('Jextra Inc.');
    expect(rendered).toContain('href="https://www.jextra.com"');
    expect(rendered).toContain('href="https://www.jextra.com/privacy"');
  });

  it('names Jextra School at the top of emails without organization branding', () => {
    const rendered = getDefaultTemplate('<p>System email</p>');

    expect(rendered).toContain('Jextra School');
  });

  it('neither links to ClassroomIO nor loads images from it', () => {
    const rendered = getDefaultTemplate('<p>System email</p>');

    expect(rendered).not.toMatch(/classroomio\.com|clsrio\.com/i);
  });
});
