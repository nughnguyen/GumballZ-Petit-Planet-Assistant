import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AppErrorBoundary } from '../src/components/app/AppErrorBoundary';
import {
  AUTHOR_NAME,
  BRAND,
  DISCORD_URL,
  GITHUB_URL,
  SUPPORT_AMOUNT_PRESETS,
  SUPPORT_PAGE_URL,
  VIETQR_ACCOUNT_NAME,
  VIETQR_ACCOUNT_NO,
  VIETQR_BANK_CODE,
  VIETQR_TRANSFER_NOTE,
  ZALO_URL,
  buildVietQrUrl,
} from '../src/config/author';

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');

describe('chống trắng màn hình', () => {
  it('refreshBackendStates + refs khai báo trước mọi useEffect trong App', () => {
    const app = read('../src/App.tsx');
    const fnStart = app.indexOf('function App() {');
    const refresh = app.indexOf('const refreshBackendStates', fnStart);
    const seqRef = app.indexOf('const backendStatesSeqRef', fnStart);
    const pendingRef = app.indexOf('const pendingRunningSyncRef', fnStart);
    const firstEffect = app.indexOf('useEffect(', fnStart);
    expect(refresh).toBeGreaterThan(fnStart);
    expect(seqRef).toBeLessThan(refresh);
    expect(pendingRef).toBeLessThan(refresh);
    expect(refresh).toBeLessThan(firstEffect);
  });

  it('main.tsx bọc AppErrorBoundary + log window.error/unhandledrejection', () => {
    const main = read('../src/main.tsx');
    expect(main).toContain('<AppErrorBoundary>');
    expect(main).toContain("window.addEventListener('error'");
    expect(main).toContain("window.addEventListener('unhandledrejection'");
    expect(main).toContain("import './gumballzpetitplanet.css';");
    expect(main).not.toContain('maapetit.css');
  });

  it('error boundary hiện lỗi tiếng Việt + nút tải lại/sao chép (inline style)', () => {
    const boundary = new AppErrorBoundary({ children: null });
    boundary.state = { error: new Error('boom-test'), componentStack: '\n at App', copied: false };
    const html = renderToStaticMarkup(boundary.render() as React.ReactElement);
    expect(html).toContain('Giao diện gặp lỗi');
    expect(html).toContain('boom-test');
    expect(html).toContain('Tải lại giao diện');
    expect(html).toContain('Sao chép lỗi');
    expect(html).not.toMatch(/[一-鿿]/);
  });
});

describe('tên nội bộ gumballzpetitplanet đồng bộ', () => {
  it('file css mới tồn tại, file cũ đã xóa, không tham chiếu lệch', () => {
    expect(existsSync(new URL('../src/gumballzpetitplanet.css', import.meta.url))).toBe(true);
    expect(existsSync(new URL('../src/maapetit.css', import.meta.url))).toBe(false);
    for (const rel of [
      '../src/main.tsx',
      '../src/index.css',
      '../src/App.tsx',
      '../src/themes/index.ts',
      '../src/components/GameKeyInput.tsx',
      '../src/components/settings/HotkeySection.tsx',
    ]) {
      const src = read(rel);
      expect(src, rel).not.toContain('maapetit.css');
      expect(src, rel).not.toContain('maapetit-overlay-window');
      expect(src, rel).not.toContain('maapetitAccent');
      expect(src, rel).not.toContain('maapetitKeyCapture');
      expect(src, rel).not.toContain('data-maapetit-accent');
    }
    expect(read('../src/index.css')).toContain('gumballzpetitplanet-overlay-window');
    expect(read('../src/index.css')).toContain('data-gumballzpetitplanet-accent');
    expect(read('../src/themes/index.ts')).toContain('dataset.gumballzpetitplanetAccent');
    expect(read('../src/App.tsx')).toContain('gumballzpetitplanet-startup-free-notice');
  });
});

describe('ủng hộ tác giả', () => {
  it('config tập trung đúng thông tin GumballZ', () => {
    expect(AUTHOR_NAME).toBe('Nguyễn Quốc Hưng');
    expect(BRAND).toBe('GumballZ Petit Planet Assistant');
    expect(GITHUB_URL).toBe('https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant');
    expect(ZALO_URL).toBe('https://zalo.me/0388205003');
    expect(SUPPORT_PAGE_URL).toBe('https://zypage.com/gumballz');
    expect(DISCORD_URL).toBe('');
    expect(VIETQR_BANK_CODE).toBe('OCB');
    expect(VIETQR_ACCOUNT_NO).toBe('0388205003');
    expect(VIETQR_ACCOUNT_NAME).toBe('NGUYEN QUOC HUNG');
    expect(VIETQR_TRANSFER_NOTE).toBe('Ung Ho GumballZ Petit');
    expect([...SUPPORT_AMOUNT_PRESETS]).toEqual([20000, 50000, 100000]);
    const qr = buildVietQrUrl(50000);
    expect(qr).toContain('img.vietqr.io/image/OCB-0388205003-compact2.png');
    expect(qr).toContain('amount=50000');
    expect(qr).toContain('addInfo=Ung+Ho+GumballZ+Petit');
  });

  it('sidebar có brand + trạng thái kết nối + nút ủng hộ + Zalo, Discord ẩn khi chưa có link', () => {
    const sidebar = read('../src/components/shell/DesktopSidebar.tsx');
    expect(sidebar).toContain('gz-brand-mark');
    expect(sidebar).toContain('gz-connection');
    expect(sidebar).toContain('<AuthorSupportButton />');
    expect(sidebar).toContain('ZALO_URL');
    expect(sidebar).toContain("DISCORD_URL !== ''");
    const support = read('../src/components/AuthorSupport.tsx');
    expect(support).toContain("DISCORD_URL !== ''");
    expect(support).not.toMatch(/[一-鿿]/);
    expect(read('../src/components/settings/AboutSection.tsx')).toContain('<AuthorSupportSection />');
  });
});

describe('neo-brutalism + bento', () => {
  it('css có viền mực dày, bóng cứng, bento grid', () => {
    const css = read('../src/gumballzpetitplanet.css');
    expect(css).toContain('--gz-border-thick: 3px solid var(--gz-ink)');
    expect(css).toContain('--gz-shadow-candy: 4px 4px 0 var(--gz-ink)');
    expect(css).toContain('.gz-bento-grid');
    expect(css).toContain('.gz-bento-wide');
    expect(css).toContain('html.dark');
    expect(css).not.toMatch(/[一-鿿]/);
  });

  it('bento đủ daily/câu cá/nấu ăn/trợ lý/sổ tay/thống kê và được gắn vào workspace', () => {
    const bento = read('../src/components/shell/BentoDashboard.tsx');
    for (const key of ['bento.daily', 'bento.fishing', 'bento.cooking', 'bento.assist', 'bento.handbook', 'bento.statistics']) {
      expect(bento).toContain(key);
    }
    expect(bento).not.toMatch(/[一-鿿]/);
    expect(read('../src/components/shell/DesktopMainWorkspace.tsx')).toContain('<BentoDashboard />');
  });
});

describe('rebrand còn sót (About/nav/accent/index)', () => {
  it('accent mặc định sakura ở mọi nguồn default/fallback, preset quece vẫn còn để chọn', () => {
    expect(read('../src/types/config.ts')).toContain("defaultAccentColor: AccentColor = 'sakura'");
    expect(read('../src/stores/appStore.ts')).toContain("accentColor: 'sakura',");
    expect(read('../src/stores/appStore.ts')).not.toContain("? 'quece' : savedAccent");
    expect(read('../src/services/appearanceStorage.ts')).toContain("accentColor: 'sakura',");
    expect(read('../src/themes/index.ts')).toContain("const DEFAULT_ACCENT: AccentColor = 'sakura';");
    expect(read('../src/themes/index.ts')).toContain('let currentAccent: AccentColor = DEFAULT_ACCENT;');
  });

  it('nav instances là "Phiên chạy" (vi), en giữ Instances, không còn fallback Thể hiện', () => {
    expect(read('../src/i18n/locales/vi-VN.ts')).toContain('instances: "Phiên chạy",');
    expect(read('../src/i18n/locales/en-US.ts')).toContain("instances: 'Instances',");
    for (const rel of ['../src/components/shell/DesktopSidebar.tsx', '../src/components/shell/DesktopMainWorkspace.tsx']) {
      expect(read(rel), rel).not.toContain("'Thể hiện'");
      expect(read(rel), rel).toContain("'Phiên chạy'");
    }
  });

  it('About ép tên brand khi interface label/name còn MaaPetit', () => {
    const about = read('../src/components/settings/AboutSection.tsx');
    expect(about).toContain('/maapetit/i.test(interfaceName)');
    expect(about).toContain('? BRAND : interfaceName');
  });

  it('index.html + tauri.conf + package.json mang tên GumballZ, lang vi', () => {
    const index = read('../index.html');
    expect(index).toContain('<html lang="vi">');
    expect(index).toContain('<title>GumballZ Petit Planet Assistant</title>');
    expect(index).not.toContain('MaaPetit');
    const tauri = read('../src-tauri/tauri.conf.json');
    expect(tauri).toContain('"productName": "GumballZ Petit Planet Assistant"');
    expect(tauri).toContain('"identifier": "com.gumballz.petitplanetassistant"');
    expect(read('../package.json')).toContain('"name": "gumballz-petit-planet-assistant-client"');
  });

  it('en-US không còn MaaPetit/MirrorChyan/architect9331/QQ groups hiển thị', () => {
    const en = read('../src/i18n/locales/en-US.ts');
    expect(en).not.toContain('MaaPetit');
    expect(en).not.toContain('MirrorChyan '); // key nội bộ downloadFromMirrorChyan được giữ
    expect(en).not.toContain('architect9331');
    expect(en).not.toContain('QQ Groups');
    expect(en).toContain('https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant');
    expect(en).toContain('https://zalo.me/0388205003');
  });
});
