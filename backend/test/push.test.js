const test = require('node:test');
const assert = require('node:assert/strict');
const { buildMessagePayload } = require('../services/pushService');
const { studySprintReminderKey } = require('../services/notificationService');

test('buildMessagePayload groups notifications per sender and links to the conversation', () => {
  const payload = buildMessagePayload('11111111-1111-4111-8111-111111111111', 'Awa', 'Salut !', 3);
  assert.equal(payload.title, 'Nouveau message de Awa');
  assert.equal(payload.body, 'Salut !');
  assert.equal(payload.url, '/messages/11111111-1111-4111-8111-111111111111');
  assert.equal(payload.tag, 'message-11111111-1111-4111-8111-111111111111');
  assert.equal(payload.unread, 3);
});

test('study sprint reminders respect the user time zone and the three daily slots', () => {
  const sprint = {
    status: 'active',
    startDate: '2026-12-05',
    endDate: '2026-12-06',
    timeZone: 'Africa/Porto-Novo',
  };
  assert.equal(studySprintReminderKey(sprint, Date.parse('2026-12-05T07:07:00Z')).key, '2026-12-05:08');
  assert.equal(studySprintReminderKey(sprint, Date.parse('2026-12-05T16:07:00Z')).key, '2026-12-05:17');
  assert.equal(studySprintReminderKey(sprint, Date.parse('2026-12-05T20:07:00Z')).key, '2026-12-05:21');
  assert.equal(studySprintReminderKey(sprint, Date.parse('2026-12-05T12:07:00Z')), null);
  assert.equal(studySprintReminderKey({ ...sprint, status: 'completed' }, Date.parse('2026-12-05T07:07:00Z')), null);
  assert.equal(studySprintReminderKey({ ...sprint, timeZone: 'bad-zone' }, Date.parse('2026-12-05T07:07:00Z')), null);
});

test('buildMessagePayload collapses whitespace, truncates the preview and ignores an unknown unread count', () => {
  const payload = buildMessagePayload('s', 'Koffi', `  a\n\n b ${'x'.repeat(300)}`, undefined);
  assert.ok(payload.body.startsWith('a b x'));
  assert.equal(payload.body.length, 140);
  assert.equal(payload.unread, undefined);
  assert.equal(buildMessagePayload('s', 'K', 'm', 0).unread, undefined);
});
