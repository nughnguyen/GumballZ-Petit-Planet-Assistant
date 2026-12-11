import { afterEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { legacyWebhookPreviewLength } from '@/utils/legacyWebhookPreview';
import { buildNotificationPreview, buildNotificationReport } from '@/utils/notificationReport';
import { renderPlain } from '@/utils/notificationRenderers';

vi.mock('@/i18n', async () => {
  const { createInstance } = await import('i18next');
  const { default: en } = await import('@/i18n/locales/en-US');
  const { default: viVN } = await import('@/i18n/locales/vi-VN');
  const instance = createInstance();
  await instance.init({
    lng: 'en-US',
    fallbackLng: 'en-US',
    resources: { 'en-US': { translation: en }, 'vi-VN': { translation: viVN } },
    interpolation: { escapeValue: false },
  });
  return { default: instance };
});

afterEach(async () => { await i18n.changeLanguage('en-US'); });

describe('plain notification report', () => {
  it('renders unverified completion in English and Vietnamese', async () => {
    const facts = {
      kind: 'run_result',
      completeness: 'unknown',
      tasks: [{ taskId: 1, label: 'Daily', seenSucceeded: true, seenFailed: false }],
    } as const;
    const report = buildNotificationReport(facts);
    expect(report.eventId).toMatch(/^[0-9a-f]{32}$/);
    expect(report.eventId).not.toBe(buildNotificationReport(facts).eventId);
    expect(renderPlain(report)).toMatchInlineSnapshot(`
      {
        "content": "Profile: Unknown
      Source was not recorded.
      Confirmed: 1 successful · 0 failed · 0 conflicting
      Overall task completion could not be verified.
      Completed: Daily

      Regards, GumballZ Petit Planet Assistant",
        "title": "GumballZ Petit Planet Assistant: Run ended with no recorded failures",
      }
    `);
    await i18n.changeLanguage('vi-VN');
    expect(renderPlain(report)).toMatchInlineSnapshot(`
      {
        "content": "Hồ sơ: Không rõ
      Chưa ghi lại nguồn.
      Đã xác nhận: 1 thành công · 0 thất bại · 0 xung đột trạng thái
      Không xác minh được mức hoàn thành tổng thể của tác vụ.
      Đã hoàn thành: Daily

      Thân ái, GumballZ Petit Planet Assistant",
        "title": "GumballZ Petit Planet Assistant: Lượt chạy kết thúc, không ghi nhận thất bại",
      }
    `);
  });

  it('shows the named Vietnamese title, recorded task timestamps and closing line', async () => {
    await i18n.changeLanguage('vi-VN');
    const sample = buildNotificationPreview();
    const preview = renderPlain(sample);
    expect(preview.title).toBe('GumballZ Petit Planet Assistant: Nhận thưởng hằng ngày, 1 tác vụ chưa hoàn tất.');
    expect(preview.content).toContain('Thời gian tác vụ: 09:00:12 – 09:10:24 (khoảng 10 phút)');
    expect(preview.content.endsWith('\nThân ái, GumballZ Petit Planet Assistant')).toBe(true);
    expect(preview.content).toContain('Hồ sơ: Nhận thưởng hằng ngày');
    const compact = renderPlain(sample, { detailLevel: 'compact' });
    expect(compact.title).toBe(preview.title);
    expect(compact.content).not.toMatch(/Hồ sơ:|Nguồn:|Đã xác nhận|Khuyến nghị|Không xác minh|quăng cần|viền vàng|cá mới|thoát|quá thời gian|hiếm/);
    expect(compact.content).toContain('Đã hoàn thành: Nhận thưởng');
    expect(compact.content).toContain('Cá câu được: 8\nThời lượng: 10 phút\nPhẩm chất: vàng 0 · tím 0');
    expect(compact.content).not.toContain('ước tính theo buổi chồng chéo');
    expect(renderPlain(sample, { detailLevel: 'compact', includeFishingStats: false }).content).not.toContain('Cá câu được:');
  });

  it('omits source, profile and advice from compact scheduled startup failures', async () => {
    await i18n.changeLanguage('vi-VN');
    const report = buildNotificationReport({
      kind: 'schedule_start_failed',
      instanceName: '日常领奖',
      source: { kind: 'schedule', policyName: '早间计划', slotLabel: '09:00' },
    });
    expect(renderPlain(report, { detailLevel: 'compact' }).content)
      .toBe('Khởi động theo lịch chưa hoàn tất.\n\nThân ái, GumballZ Petit Planet Assistant');
  });

  it('keeps failure evidence first and caps failures, successes and rare fish independently', () => {
    const sample = buildNotificationPreview();
    if (sample.kind !== 'run_result' || !sample.fishing) throw Error('Missing sample fishing data');
    const fishing = {
      ...sample.fishing,
      fishNames: { ...sample.fishing.fishNames, status: 'complete' as const },
      rareFish: Array.from({ length: 12 }, (_, i) => ({
        name: 'Rare ' + (i + 1) + '!', rarity: 'gold' as const, count: 1,
      })),
    };
    const report = buildNotificationReport({
      kind: 'run_result',
      completeness: 'unknown',
      instanceName: 'My config',
      fishing,
      tasks: [
        ...Array.from({ length: 11 }, (_, i) => ({
          taskId: i, label: 'Success ' + (i + 1) + '!', seenSucceeded: true, seenFailed: false,
        })),
        ...Array.from({ length: 7 }, (_, i) => ({
          taskId: i + 11, label: 'Failure ' + (i + 1) + '!', seenSucceeded: i === 0, seenFailed: true,
        })),
      ],
    });
    const { content } = renderPlain(report);
    expect(content.indexOf('Failure 1!')).toBeLessThan(content.indexOf('Success 1!'));
    expect(content.indexOf('Success 1!')).toBeLessThan(content.indexOf('Rare 1!'));
    expect(content).toContain('2 additional items with failure evidence');
    expect(content).toContain('1 additional successful tasks');
    expect(content).toContain('2 additional entries');
    expect(content).not.toMatch(/Failure 6!|Success 11!|Rare 11!/);
    expect(content).toMatch(/overlap/i);
    const compact = renderPlain(report, { detailLevel: 'compact' }).content;
    expect(compact).toContain('Failure 1!');
    expect(compact).toContain('Success 1!');
    expect(compact).toContain('1 additional successful tasks');
    expect(compact).not.toMatch(/My config|Profile:|Source was|Confirmed:|Overall task completion|Success 11!|Rare 1!|overlap/i);
    expect(renderPlain(report, { includeFishingStats: false }).content).not.toContain('Rare 1!');
  });

  it('filters known credentials, URLs, local paths and unknown callback entries before rendering', () => {
    const report = buildNotificationReport({
      kind: 'run_result',
      completeness: 'unknown',
      instanceName: 'label https://private.example/secret',
      source: { kind: 'schedule', policyName: 'C:\\User Files\\private.txt', slotLabel: 'uid=987654' },
      tasks: [{
        taskId: 1, label: 'Daily short-credential',
        entry: '/home/private/file.log', seenSucceeded: false, seenFailed: true,
      }],
    }, ['short-credential']);
    const secrets = /private|short-credential|987654/;
    expect(JSON.stringify(report)).not.toMatch(secrets);
    expect(renderPlain(report).content).not.toMatch(secrets);
    expect(renderPlain(buildNotificationPreview()).content).not.toMatch(secrets);
  });
});

describe('legacy GET preview', () => {
  it('counts the encoded UTF-8 URL without exposing the template or expanding inserted placeholders', () => {
    const template = ' https://test.invalid/鱼?title={title}&c={content}&t={time} ';
    const expected = 'https://test.invalid/%E9%B1%BC?title=%E9%B1%BC%21&c=%7Btitle%7D%F0%9F%A6%80&t={time}';
    expect(legacyWebhookPreviewLength(template, { title: '鱼!', content: '{title}🦀' }))
      .toBe(Buffer.byteLength(expected));
  });

  it.each([2000, 2001, 4096, 4097, 8192])('returns the full %i-byte sample length', (size) => {
    const base = 'https://test.invalid/?q=';
    expect(legacyWebhookPreviewLength(base + '{content}', {
      title: '', content: 'a'.repeat(size - base.length),
    })).toBe(size);
  });
});
