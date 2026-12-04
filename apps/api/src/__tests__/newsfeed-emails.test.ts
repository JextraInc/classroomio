import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Jextra: newsfeed emails must link to our own course site and leave replies to
// EMAIL_REPLY_TO, instead of pointing at ClassroomIO's cloud and noreply address.
const mocks = vi.hoisted(() => {
  // Read by @cio/core/config/env when the service is imported, as on a self-hosted install.
  vi.stubEnv('DASHBOARD_ORIGIN', 'https://school.example.com');

  return {
    enqueueTransactionalEmail: vi.fn(),
    createNewsfeed: vi.fn(),
    createNewsfeedComment: vi.fn(),
    getNewsfeedById: vi.fn(),
    getNewsfeedForEmail: vi.fn()
  };
});

vi.mock('@cio/db/queries/newsfeed', () => ({
  createNewsfeed: mocks.createNewsfeed,
  createNewsfeedComment: mocks.createNewsfeedComment,
  getNewsfeedById: mocks.getNewsfeedById,
  getNewsfeedForEmail: mocks.getNewsfeedForEmail
}));

vi.mock('@api/services/jobs', () => ({ enqueueTransactionalEmail: mocks.enqueueTransactionalEmail }));

vi.mock('@cio/email', () => ({
  buildEmailBranding: vi.fn(() => ({})),
  buildEmailFromName: vi.fn((name: string) => name)
}));

import { createNewsfeedCommentService, createNewsfeedService } from '@api/services/newsfeed/newsfeed';

const feedData = {
  feedId: 'feed-1',
  courseId: 'course-1',
  courseTitle: 'Zero to Vibecoder',
  content: '<p>Welcome to the course</p>',
  author: { groupMemberId: 'member-teacher', fullname: 'Tina Teacher', email: 'tina@example.com' },
  organization: { id: 'org-1', name: 'Jextra School', siteName: 'jextra', avatarUrl: null, theme: null },
  courseMembers: [{ email: 'sam@example.com', fullname: 'Sam Student' }]
};

async function queuedEmail(template: string) {
  await vi.waitFor(() => expect(mocks.enqueueTransactionalEmail).toHaveBeenCalledWith(template, expect.anything()));

  return mocks.enqueueTransactionalEmail.mock.calls.find(([name]) => name === template)![1];
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.enqueueTransactionalEmail.mockResolvedValue(undefined);
  mocks.createNewsfeed.mockResolvedValue({ id: 'feed-1', courseId: 'course-1' });
  mocks.createNewsfeedComment.mockResolvedValue({ id: 1, courseNewsfeedId: 'feed-1' });
  mocks.getNewsfeedById.mockResolvedValue({ id: 'feed-1', courseId: 'course-1' });
  mocks.getNewsfeedForEmail.mockResolvedValue(feedData);
});

afterAll(() => {
  vi.unstubAllEnvs();
});

describe('newsfeed post email', () => {
  const post = { courseId: 'course-1', content: '<p>Welcome to the course</p>' };

  it('links to the post on the course site', async () => {
    await createNewsfeedService('course-1', 'member-teacher', post);

    const email = await queuedEmail('newsfeedPost');
    expect(email.fields.postLink).toBe('https://school.example.com/courses/course-1?feedId=feed-1');
  });

  it('sends replies to the author of the post', async () => {
    await createNewsfeedService('course-1', 'member-teacher', post);

    const email = await queuedEmail('newsfeedPost');
    expect(email.replyTo).toBe('tina@example.com');
  });

  it('leaves the reply-to to the default when the author has no email address', async () => {
    mocks.getNewsfeedForEmail.mockResolvedValue({ ...feedData, author: { ...feedData.author, email: null } });

    await createNewsfeedService('course-1', 'member-teacher', post);

    const email = await queuedEmail('newsfeedPost');
    expect(email.replyTo).toBeUndefined();
  });
});

describe('newsfeed comment email', () => {
  it('links to the post on the course site', async () => {
    await createNewsfeedCommentService('course-1', 'feed-1', 'member-student', '<p>Great post</p>');

    const email = await queuedEmail('newsfeedComment');
    expect(email.fields.postLink).toBe('https://school.example.com/courses/course-1?feedId=feed-1');
  });

  it('leaves the reply-to to the default', async () => {
    await createNewsfeedCommentService('course-1', 'feed-1', 'member-student', '<p>Great post</p>');

    const email = await queuedEmail('newsfeedComment');
    expect(email.replyTo).toBeUndefined();
  });
});
