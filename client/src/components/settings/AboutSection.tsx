import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, ExternalLink, MessageCircle } from 'lucide-react';
import clsx from 'clsx';
import { openUrl } from '@tauri-apps/plugin-opener';

import { useAppStore } from '@/stores/appStore';
import { useShallow } from 'zustand/react/shallow';
import { ManualWelcomeDialog } from '@/components/WelcomeDialog';
import { getInterfaceLangKey } from '@/i18n';
import { isTauri, loggers } from '@/utils';
import { AUTHOR_NAME, BRAND, GITHUB_URL, ZALO_URL } from '@/config/author';
import { AuthorSupportSection, openAuthorLink } from '@/components/AuthorSupport';
import {
  resolveContent,
  loadIconAsDataUrl,
  simpleMarkdownToHtml,
  resolveI18nText,
} from '@/services/contentResolver';

interface ResolvedContent {
  description: string;
  license: string;
  contact: string;
  iconPath: string | undefined;
}

export function AboutSection() {
  const { t, i18n } = useTranslation();
  const isVi = (i18n.language || '').toLowerCase().startsWith('vi');
  const { projectInterface, interfaceTranslations, basePath, language } = useAppStore(
    useShallow((state) => ({
      projectInterface: state.projectInterface,
      interfaceTranslations: state.interfaceTranslations,
      basePath: state.basePath,
      language: state.language,
    })),
  );

  const [resolvedContent, setResolvedContent] = useState<ResolvedContent>({
    description: '',
    license: '',
    contact: '',
    iconPath: undefined,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [showWelcomeDialog, setShowWelcomeDialog] = useState(false);
  const closeWelcomeDialog = useCallback(() => setShowWelcomeDialog(false), []);

  const langKey = getInterfaceLangKey(language);
  const translations = interfaceTranslations[langKey];

  // Tên hiển thị luôn lấy từ brand config: interface.json còn label/name cũ
  // (MaaPetit) cũng không được đè lên thương hiệu GumballZ.
  const interfaceName =
    resolveI18nText(projectInterface?.label, translations) || projectInterface?.name || '';
  const projectName = /maapetit/i.test(interfaceName) || !interfaceName ? BRAND : interfaceName;
  const repositoryUrl = GITHUB_URL;
  //   const version = projectInterface?.version || '0.1.0';

  // 解析内容（支持文件路径、URL、国际化）
  useEffect(() => {
    if (!projectInterface) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    const loadContent = async () => {
      setIsLoading(true);

      const options = { translations, basePath };

      const [description, license, contact, iconPath] = await Promise.all([
        resolveContent(projectInterface.description, options),
        resolveContent(projectInterface.license, options),
        resolveContent(projectInterface.contact, options),
        loadIconAsDataUrl(projectInterface.icon, basePath, translations),
      ]);

      if (cancelled) return;
      setResolvedContent({ description, license, contact, iconPath });
      setIsLoading(false);
    };

    void loadContent();
    return () => {
      cancelled = true;
    };
  }, [projectInterface, langKey, basePath, translations]);

  const handleOpenExternalLink = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, url: string) => {
      if (!isTauri()) return;
      e.preventDefault();
      openUrl(url).catch((err) => {
        loggers.ui.error('Failed to open external URL in AboutSection:', err);
      });
    },
    [],
  );

  // 渲染 Markdown 内容
  const renderMarkdown = (content: string) => {
    if (!content) return null;
    return (
      <div
        className="text-sm text-text-secondary prose prose-sm max-w-none"
        dangerouslySetInnerHTML={{ __html: simpleMarkdownToHtml(content) }}
      />
    );
  };

  const version = projectInterface?.version;

  return (
    <section id="section-about" className="flex-1 flex flex-col gap-4">
      <h2 className="text-base font-bold text-text-primary">{t('about.title')}</h2>

      {/* 项目标识与快捷动作 */}
      <div className="mp-card">
        <div className="px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {resolvedContent.iconPath ? (
              <img
                src={resolvedContent.iconPath}
                alt={projectName}
                className="w-14 h-14 rounded-[16px] object-contain shrink-0"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                }}
              />
            ) : null}
            <div
              className={clsx(
                'gz-brand-mark gz-brand-mark-lg',
                resolvedContent.iconPath && 'hidden',
              )}
            >
              <span aria-hidden="true">{projectName.charAt(0).toUpperCase()}</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-text-primary leading-6">{projectName}</h3>
                {version && (
                  <span className="mp-pill mp-pill-accent font-mono">
                    {version.startsWith('v') ? version : `v${version}`}
                  </span>
                )}
              </div>
              {resolvedContent.description && (
                <div className="mt-1 text-[13px] text-text-secondary">
                  {renderMarkdown(resolvedContent.description)}
                </div>
              )}
              <div className="mt-1.5 text-[13px] text-text-secondary">
                {isVi ? 'Tác giả: ' : 'Author: '}
                <span className="font-bold text-text-primary">{AUTHOR_NAME}</span>
                {' (GumballZ)'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {projectInterface?.welcome && (
              <button
                type="button"
                onClick={() => setShowWelcomeDialog(true)}
                className="mp-btn mp-btn-sm"
              >
                {t('welcome.viewAgain')}
              </button>
            )}
            <button type="button" onClick={() => openAuthorLink(ZALO_URL)} className="mp-btn mp-btn-sm">
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Zalo</span>
            </button>
            <a
              href={repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={t('about.supportProjectHint', { projectName })}
              onClick={(event) => {
                if (isTauri()) {
                  event.preventDefault();
                  void openUrl(repositoryUrl).catch((error) => {
                    loggers.ui.error('Mở kho dự án thất bại:', error);
                  });
                }
              }}
              className="mp-btn mp-btn-sm mp-btn-primary"
            >
              <span>{t('about.supportProject')}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      {/* 免费开源防骗声明（统一 1px 细边框，禁左侧 4px 粗彩条） */}
      <div className="rounded-[16px] border border-error/25 bg-error/6 px-4 py-3.5 space-y-1.5">
        <div className="text-sm font-bold text-error">{t('about.freeNoticeTitle')}</div>
        <p className="text-[13px] leading-5 text-text-primary">{t('about.freeNoticeBody')}</p>
        <p className="text-xs leading-5 text-text-secondary">
          {t('about.freeNoticeChannels')}{' '}
          <a
            href={repositoryUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(event) => {
              if (isTauri()) {
                event.preventDefault();
                void openUrl(repositoryUrl).catch((error) => {
                  loggers.ui.error('Mở kho dự án thất bại:', error);
                });
              }
            }}
            className="font-mono text-accent hover:underline break-all"
          >
            {repositoryUrl}
          </a>
        </p>
        <p className="text-xs leading-5 text-text-muted">{t('about.freeNoticeMirrorNote')}</p>
      </div>

      <AuthorSupportSection />

      {/* 联系方式与许可证（上下两行左对齐） */}
      {isLoading ? (
        <div className="mp-card py-6 flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-accent" />
        </div>
      ) : (
        (resolvedContent.contact || resolvedContent.license) && (
          <div className="mp-card divide-y divide-border">
            {resolvedContent.contact && (
              <div className="px-4 py-3 space-y-1">
                <div className="mp-set-row-label">{t('about.contact')}</div>
                <div className="text-xs leading-5 text-text-secondary">
                  {renderMarkdown(resolvedContent.contact)}
                </div>
              </div>
            )}

            {resolvedContent.license && (
              <div className="px-4 py-3 space-y-1">
                <div className="mp-set-row-label">{t('about.license')}</div>
                <div className="font-mono text-xs leading-5 text-text-secondary">
                  {renderMarkdown(resolvedContent.license)}
                </div>
              </div>
            )}
          </div>
        )
      )}

      {/* 底部居中声明（固定贴底） */}
      <footer className="mt-auto pt-4 border-t border-border text-center text-xs text-text-muted">
        Powered by{' '}
        <a
          href="https://maafw.xyz"
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => handleOpenExternalLink(e, 'https://maafw.xyz')}
          className="text-accent font-medium hover:underline"
        >
          MaaFramework
        </a>
        {' & '}
        <a
          href="https://github.com/MistEO/MXU"
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => handleOpenExternalLink(e, 'https://github.com/MistEO/MXU')}
          className="text-accent font-medium hover:underline"
        >
          MXU
        </a>
      </footer>

      {showWelcomeDialog && projectInterface?.welcome && (
        <ManualWelcomeDialog onClose={closeWelcomeDialog} />
      )}
    </section>
  );
}
