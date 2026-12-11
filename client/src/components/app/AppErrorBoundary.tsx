import { Component, type ErrorInfo, type ReactNode } from 'react';
import { loggers } from '@/utils/logger';

/**
 * Lưới an toàn cuối cùng cho toàn bộ cây React.
 *
 * Trước đây app không có error boundary nào: bất kỳ lỗi render nào
 * (vd ReferenceError do HMR/transform lệch, dữ liệu config thiếu field)
 * cũng làm React unmount toàn bộ cây và người dùng chỉ thấy màn hình
 * trắng tinh, không biết lỗi gì và không có cách khôi phục ngoài tắt app.
 *
 * Fallback cố ý dùng inline style thuần, không phụ thuộc Tailwind/theme
 * token/i18n — vì chính các lớp đó cũng có thể là thứ vừa hỏng.
 */
interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  error: Error | null;
  componentStack: string;
  copied: boolean;
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null, componentStack: '', copied: false };

  static getDerivedStateFromError(error: Error): Partial<AppErrorBoundaryState> {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    this.setState({ componentStack: info.componentStack ?? '' });
    // Log rõ ra console để người dùng/dev chụp lại được, đồng thời ghi vào
    // file log của app qua logger chung.
    console.error('[AppErrorBoundary] Lỗi render không khôi phục được:', error, info.componentStack);
    loggers.app.error('Lỗi render không khôi phục được (error boundary):', error);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleCopy = (): void => {
    const { error, componentStack } = this.state;
    const text = [
      'GumballZ Petit Planet Assistant — lỗi giao diện',
      `${error?.name ?? 'Error'}: ${error?.message ?? ''}`,
      error?.stack ?? '',
      componentStack,
    ]
      .filter(Boolean)
      .join('\n');
    void navigator.clipboard
      ?.writeText(text)
      .then(() => this.setState({ copied: true }))
      .catch(() => this.setState({ copied: false }));
  };

  render(): ReactNode {
    const { error, componentStack, copied } = this.state;
    if (!error) return this.props.children;

    return (
      <div
        role="alert"
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          boxSizing: 'border-box',
          background: '#f8fafc',
          color: '#0f172a',
          fontFamily: "'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif",
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 640,
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 16,
            padding: 28,
            boxShadow: '0 16px 40px -16px rgb(76 29 149 / 0.25)',
          }}
        >
          <h1 style={{ margin: '0 0 8px', fontSize: 20, lineHeight: 1.35 }}>
            Giao diện gặp lỗi và không hiển thị được
          </h1>
          <p style={{ margin: '0 0 16px', fontSize: 14, lineHeight: 1.6, color: '#475569' }}>
            GumballZ Petit Planet Assistant vừa gặp lỗi khi vẽ màn hình. Hãy bấm{' '}
            <strong>Tải lại giao diện</strong> để thử lại. Nếu lỗi lặp lại, bấm{' '}
            <strong>Sao chép lỗi</strong> và gửi kèm khi báo lỗi cho tác giả (Zalo/Discord) để được
            hỗ trợ nhanh hơn.
          </p>
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: 10,
              padding: '10px 12px',
              fontFamily: 'ui-monospace, Consolas, monospace',
              fontSize: 12.5,
              lineHeight: 1.55,
              color: '#991b1b',
              wordBreak: 'break-word',
              whiteSpace: 'pre-wrap',
              maxHeight: 220,
              overflow: 'auto',
            }}
          >
            {error.name}: {error.message}
            {componentStack ? `\n${componentStack.trim()}` : ''}
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                border: 'none',
                borderRadius: 999,
                padding: '10px 20px',
                fontSize: 14,
                fontWeight: 600,
                color: '#ffffff',
                background: 'linear-gradient(120deg, #db2777 0%, #7c3aed 100%)',
                cursor: 'pointer',
              }}
            >
              Tải lại giao diện
            </button>
            <button
              type="button"
              onClick={this.handleCopy}
              style={{
                border: '1px solid #cbd5e1',
                borderRadius: 999,
                padding: '10px 20px',
                fontSize: 14,
                fontWeight: 600,
                color: '#0f172a',
                background: '#ffffff',
                cursor: 'pointer',
              }}
            >
              {copied ? 'Đã sao chép ✓' : 'Sao chép lỗi'}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
