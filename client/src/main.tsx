import React from 'react';
import ReactDOM from 'react-dom/client';
import { AppTooltipProvider } from './components/ui/Tooltip';
import '@fontsource-variable/noto-sans-sc';
import App from './App';
import { FishingOverlayApp } from './components/FishingOverlayApp';
import { DebugOverlayApp } from './components/DebugOverlayApp';
import { AppErrorBoundary } from './components/app/AppErrorBoundary';
import { installAutoTruncateTitle } from './utils/autoTruncateTitle';
import './i18n';
import './index.css';
import './gumballzpetitplanet.css';

// Log rõ lỗi toàn cục ra console thay vì để chúng biến mất sau màn hình
// trắng: lỗi render được AppErrorBoundary hiển thị, còn unhandled rejection
// / lỗi ngoài React ít nhất phải nhìn thấy được khi mở DevTools.
window.addEventListener('error', (event) => {
  console.error('[window.error]', event.message, event.error ?? '');
});
window.addEventListener('unhandledrejection', (event) => {
  console.error('[unhandledrejection]', event.reason);
});

const windowParam = new URLSearchParams(window.location.search).get('window');
const isFishingOverlay = windowParam === 'fishing-overlay';
const isDebugOverlay = windowParam === 'debug-overlay';

if (isFishingOverlay) {
  document.documentElement.classList.add('gumballzpetitplanet-overlay-window');
  document.body.classList.add('gumballzpetitplanet-overlay-window');
} else if (!isDebugOverlay) {
  installAutoTruncateTitle();
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  // Không có #root thì React không mount được gì cả — báo rõ thay vì trắng.
  document.body.textContent =
    'GumballZ Petit Planet Assistant: không tìm thấy phần tử #root để hiển thị giao diện. Hãy tải lại trang.';
  throw new Error('Missing #root element');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <AppErrorBoundary>
      {isFishingOverlay ? (
        <FishingOverlayApp />
      ) : isDebugOverlay ? (
        <DebugOverlayApp />
      ) : (
        <AppTooltipProvider delayDuration={300}>
          <App />
        </AppTooltipProvider>
      )}
    </AppErrorBoundary>
  </React.StrictMode>,
);
