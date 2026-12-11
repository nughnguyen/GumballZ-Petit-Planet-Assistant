import { useTranslation } from 'react-i18next';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { isTauri, loggers } from '@/utils';
import { useAppStore } from '@/stores/appStore.ts';
import { useShallow } from 'zustand/react/shallow';
import { SwitchButton } from '@/components/FormControls.tsx';
import { HelpTip } from '@/components/ui/HelpTip';

export function WebServerSection({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const {
    allowLanAccess,
    setAllowLanAccess,
    webServerEnabled,
    setWebServerEnabled,
    webServerPort: configuredPort,
    setWebServerPort: setConfiguredPort,
  } = useAppStore(
    useShallow((state) => ({
      allowLanAccess: state.allowLanAccess,
      setAllowLanAccess: state.setAllowLanAccess,
      webServerEnabled: state.webServerEnabled,
      setWebServerEnabled: state.setWebServerEnabled,
      webServerPort: state.webServerPort,
      setWebServerPort: state.setWebServerPort,
    })),
  );
  const [showRestartPrompt, setShowRestartPrompt] = useState(false);
  const [portInput, setPortInput] = useState(String(configuredPort));
  const [webServerPort, setWebServerPort] = useState<number>(0);
  const [lanIp, setLanIp] = useState<string | null>(null);

  useEffect(() => {
    setPortInput(String(configuredPort));
  }, [configuredPort]);

  useEffect(() => {
    const loadWebServerInfo = async () => {
      if (isTauri()) {
        try {
          const { invoke } = await import('@tauri-apps/api/core');
          const [port, localIp] = await Promise.all([
            invoke<number>('get_web_server_port'),
            invoke<string | null>('get_local_lan_ip'),
          ]);
          setWebServerPort(port);
          setLanIp(localIp);
        } catch {}
      } else {
        const port = parseInt(window.location.port, 10);
        if (port) setWebServerPort(port);
      }
    };
    void loadWebServerInfo();
  }, []);

  const listeningAddress = (() => {
    if (window.location.host && !isTauri()) {
      return window.location.origin;
    }
    if (!webServerPort) return null;
    const host = allowLanAccess ? lanIp || '127.0.0.1' : '127.0.0.1';
    return `http://${host}:${webServerPort}`;
  })();

  const configuredAddress = (() => {
    if (listeningAddress || !configuredPort) return null;
    const host = allowLanAccess ? lanIp || '127.0.0.1' : '127.0.0.1';
    return `http://${host}:${configuredPort}`;
  })();

  const handleLanAccessToggle = useCallback(
    (v: boolean) => {
      setAllowLanAccess(v);
      if (isTauri()) setShowRestartPrompt(true);
    },
    [setAllowLanAccess],
  );

  const handleWebServerToggle = useCallback(
    (v: boolean) => {
      setWebServerEnabled(v);
      if (isTauri()) setShowRestartPrompt(true);
    },
    [setWebServerEnabled],
  );

  const handlePortBlur = useCallback(() => {
    const parsed = parseInt(portInput, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 65535) {
      setPortInput(String(configuredPort));
      return;
    }
    if (parsed !== configuredPort) {
      setConfiguredPort(parsed);
      if (isTauri()) setShowRestartPrompt(true);
    }
  }, [portInput, configuredPort, setConfiguredPort]);

  const handleRestart = useCallback(async () => {
    try {
      const { restartApp } = await import('@/services/updateService.ts');
      await restartApp();
    } catch (err) {
      loggers.ui.error('Khởi động lại thất bại:', err);
    }
  }, []);

  const [copiedAddr, setCopiedAddr] = useState(false);

  const handleOpenWebServer = useCallback(async () => {
    if (!listeningAddress) return;
    if (isTauri()) {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(listeningAddress);
    } else {
      window.open(listeningAddress, '_blank');
    }
  }, [listeningAddress]);

  const displayAddress = listeningAddress || configuredAddress;

  const handleCopyAddress = useCallback(() => {
    if (!displayAddress) return;
    void navigator.clipboard.writeText(displayAddress).then(() => {
      setCopiedAddr(true);
      window.setTimeout(() => setCopiedAddr(false), 1500);
    });
  }, [displayAddress]);

  return (
    <section id="section-webserver" className="space-y-4">
      {!compact && (
        <h2 className="text-base font-bold text-text-primary">{t('webserver.title')}</h2>
      )}

      <div className="mp-card">
        <div className="mp-set-row">
          <div className="mp-set-row-left">
            <div className="flex items-center gap-2">
              <div className="mp-set-row-label">
                <span>{t('webserver.enabled')}</span>
                <HelpTip
                  alwaysVisible
                  content="Sau khi tắt, máy chủ Web tích hợp sẽ không khởi động (sửa xong cần khởi động lại mới hiệu lực)"
                />
              </div>
              {listeningAddress && <span className="mp-pill mp-pill-ok">Đang chạy</span>}
            </div>
          </div>
          <div className="mp-set-row-right">
            <SwitchButton value={webServerEnabled} onChange={handleWebServerToggle} />
          </div>
        </div>

        <div className="mp-set-row">
          <div className="mp-set-row-left">
            <div className="mp-set-row-label">
              <span>Địa chỉ dịch vụ Web</span>
              <HelpTip
                alwaysVisible
                content="Mở trong trình duyệt để xem từ xa trạng thái chạy và cấu hình nhiệm vụ"
              />
            </div>
          </div>
          <div className="mp-set-row-right">
            <span className="h-8 px-3 rounded-[8px] border border-border bg-bg-canvas inline-flex items-center font-mono text-xs text-text-primary max-w-[240px] truncate">
              {displayAddress ?? 'Chưa lắng nghe'}
            </span>
            <button
              type="button"
              disabled={!displayAddress}
              onClick={handleCopyAddress}
              className="mp-btn mp-btn-sm disabled:opacity-45"
            >
              {copiedAddr ? (
                <Check className="w-3.5 h-3.5 text-success" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedAddr ? 'Đã sao chép' : 'Sao chép'}</span>
            </button>
            <button
              type="button"
              disabled={!listeningAddress}
              onClick={handleOpenWebServer}
              className="mp-btn mp-btn-sm disabled:opacity-45"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Mở</span>
            </button>
          </div>
        </div>

        <div className="mp-set-row">
          <div className="mp-set-row-left">
            <div className="mp-set-row-label">
              <span>{t('webserver.port')}</span>
              <HelpTip
                alwaysVisible
                content="Tùy chỉnh cổng lắng nghe máy chủ Web (mặc định 12701, khởi động lại mới hiệu lực)"
              />
            </div>
          </div>
          <div className="mp-set-row-right">
            <input
              type="number"
              min={1}
              max={65535}
              value={portInput}
              aria-label={t('webserver.port')}
              onChange={(e) => setPortInput(e.target.value)}
              onBlur={handlePortBlur}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur();
              }}
              className="mp-input !h-8 w-[120px] font-mono text-right tabular-nums"
            />
          </div>
        </div>

        <div className="mp-set-row">
          <div className="mp-set-row-left">
            <div className="mp-set-row-label">
              <span>{t('webserver.allowLanAccess', 'Cho phép truy cập LAN')}</span>
              <HelpTip
                alwaysVisible
                content="Sau khi bật, Web UI sẽ lắng nghe 0.0.0.0, cho phép thiết bị khác trong mạng nội bộ truy cập"
              />
            </div>
          </div>
          <div className="mp-set-row-right">
            <SwitchButton value={allowLanAccess} onChange={handleLanAccessToggle} />
          </div>
        </div>
      </div>

      {showRestartPrompt && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-accent/30 bg-accent/6 px-4 py-3 text-[13px]">
          <span className="text-text-primary">{t('webserver.restartMessage')}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowRestartPrompt(false)}
              className="mp-btn mp-btn-sm mp-btn-ghost"
            >
              {t('webserver.restartLater')}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="mp-btn mp-btn-sm mp-btn-primary"
            >
              {t('webserver.restartNow')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
