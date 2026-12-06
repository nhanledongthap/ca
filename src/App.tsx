import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import html2canvas from 'html2canvas-pro';
import {
  ArrowUpDown,
  Camera,
  Check,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  Link2,
  Moon,
  RotateCcw,
  Search,
  Share2,
  Sun,
  Upload,
} from 'lucide-react';
import { BaselineAndRules } from './components/BaselineAndRules';
import { SnapshotSheet } from './components/SnapshotSheet';
import { StoreDetailModal } from './components/StoreDetailModal';
import { TopBar } from './components/TopBar';
import {
  buildZaloSummary,
  calculateLeaderboard,
  formatDateTimeVi,
  formatPct,
  formatSignedPct,
  formatVnd,
  parseReportFile,
  SAMPLE_REPORT,
  type CalculatedStoreRow,
  type ParsedReport,
} from './lib/competition';
import {
  loadStaticGitHubFallback,
  saveSharedReport,
  subscribeLatestReport,
} from './lib/firebase';

const THEME_KEY = 'td12_theme_v1';

type FilterMode = 'all' | 'prize' | 'qualified' | 'unqualified';
type SortKey = 'default' | 'growth' | 'avg' | 't12' | 'name';

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const snapshotRef = useRef<HTMLDivElement | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
    } catch {
      // ignore storage errors
    }
    return false;
  });

  // Shared report from Firestore (live) or GitHub static JSON fallback + optional sample preview
  const [sharedReport, setSharedReport] = useState<ParsedReport | null>(null);
  const [githubFallbackReport, setGithubFallbackReport] = useState<ParsedReport | null>(null);
  const [isLoadingShared, setIsLoadingShared] = useState(true);
  const [localOverrideReport, setLocalOverrideReport] = useState<ParsedReport | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isSavingShared, setIsSavingShared] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [sortKey, setSortKey] = useState<SortKey>('default');
  const [sortAsc, setSortAsc] = useState(false);

  const [selectedStoreMst, setSelectedStoreMst] = useState<number | null>(null);

  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedDataUrl, setCapturedDataUrl] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [captureMsg, setCaptureMsg] = useState<string | null>(null);

  const [copiedZalo, setCopiedZalo] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Load static fallback JSON from repo (public/data/latest-report.json) if available
  useEffect(() => {
    void loadStaticGitHubFallback().then((fallback) => {
      if (fallback) {
        setGithubFallbackReport(fallback);
      }
    });
  }, []);

  // Live sync latest shared report from Firestore for all visitors (no login required)
  useEffect(() => {
    const unsubscribe = subscribeLatestReport(
      (latest) => {
        setSharedReport(latest);
        setIsLoadingShared(false);
      },
      (err) => {
        console.error('Failed to subscribe latest report:', err);
        setErrorMsg('Không kết nối được máy chủ lưu trữ dữ liệu. Vui lòng kiểm tra mạng và tải lại trang.');
        setIsLoadingShared(false);
      }
    );
    return unsubscribe;
  }, []);

  const report = localOverrideReport ?? sharedReport ?? githubFallbackReport;

  const computed = useMemo(() => {
    if (!report) return null;
    return calculateLeaderboard(report.rows);
  }, [report]);

  const selectedStore = useMemo(() => {
    if (!computed || selectedStoreMst === null) return null;
    return computed.list.find((s) => s.mst === selectedStoreMst) ?? null;
  }, [computed, selectedStoreMst]);

  const filteredAndSortedRows = useMemo(() => {
    if (!computed) return [];
    const q = searchQuery.trim().toLowerCase();

    const filtered = computed.list.filter((row) => {
      if (q && !row.ten.toLowerCase().includes(q) && !String(row.mst).includes(q)) {
        return false;
      }
      if (filterMode === 'prize') return row.money > 0;
      if (filterMode === 'qualified') return row.ok;
      if (filterMode === 'unqualified') return !row.ok;
      return true;
    });

    if (sortKey === 'default') {
      return sortAsc ? [...filtered].reverse() : filtered;
    }

    const dir = sortAsc ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortKey === 'growth') return (a.g - b.g) * dir;
      if (sortKey === 'avg') return (a.avg - b.avg) * dir;
      if (sortKey === 't12') return (a.t12 - b.t12) * dir;
      return a.ten.localeCompare(b.ten, 'vi') * dir;
    });
  }, [computed, searchQuery, filterMode, sortKey, sortAsc]);

  const handleSortClick = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'name');
    }
  };

  const handleFile = useCallback(async (file: File) => {
    setErrorMsg(null);
    setStatusMsg(null);
    setCapturedDataUrl(null);
    setCapturedBlob(null);
    setCaptureMsg(null);
    setIsParsing(true);

    try {
      const parsed = await parseReportFile(file);
      setSelectedStoreMst(null);
      setIsParsing(false);
      setIsSavingShared(true);

      try {
        await saveSharedReport(parsed);
        setLocalOverrideReport(null);
        if (parsed.miss > 0) {
          setErrorMsg(
            `Đã cập nhật dữ liệu mới nhất nhưng chỉ tìm thấy ${parsed.rows.length}/21 siêu thị trong file.`
          );
        } else {
          setStatusMsg(
            `Đã cập nhật và ghi đè dữ liệu ngày ${parsed.date} thành công (${parsed.rows.length}/21 siêu thị). Mọi người mở trang web đều xem được dữ liệu mới này.`
          );
        }
      } catch (saveErr) {
        console.error('Failed to save shared report:', saveErr);
        setLocalOverrideReport(parsed);
        setErrorMsg(
          'Đọc file thành công nhưng chưa lưu được lên máy chủ chung. Vui lòng kiểm tra kết nối mạng và thử lại.'
        );
      } finally {
        setIsSavingShared(false);
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Không đọc được file Excel.';
      setErrorMsg(message);
      setIsParsing(false);
      setIsSavingShared(false);
    }
  }, []);

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleLoadSample = () => {
    setErrorMsg(null);
    setCapturedDataUrl(null);
    setCapturedBlob(null);
    setCaptureMsg(null);
    setSelectedStoreMst(null);
    setLocalOverrideReport(SAMPLE_REPORT);
    setStatusMsg('Đang hiển thị dữ liệu mẫu để xem thử giao diện.');
  };

  const handleBackToShared = () => {
    setLocalOverrideReport(null);
    setSelectedStoreMst(null);
    setErrorMsg(null);
    setStatusMsg(null);
    setCapturedDataUrl(null);
    setCapturedBlob(null);
    setCaptureMsg(null);
  };

  const handleDownloadJsonData = () => {
    if (!report) return;
    const payload = {
      report: {
        date: report.date,
        fileName: report.fileName ?? 'bao-cao-ngay.xlsx',
        miss: report.miss,
        rows: report.rows,
        updatedAt: report.updatedAt ?? new Date().toISOString(),
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'latest-report.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const triggerDownload = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCapturePng = async () => {
    if (!report || !snapshotRef.current) return;
    setIsCapturing(true);
    setCaptureMsg('Đang tạo hình báo cáo...');
    setCapturedDataUrl(null);
    setCapturedBlob(null);

    try {
      await new Promise((r) => setTimeout(r, 80));
      const canvas = await html2canvas(snapshotRef.current, {
        scale: 2,
        backgroundColor: isDark ? '#121A15' : '#F6F8F6',
        useCORS: true,
        logging: false,
      });

      const dataUrl = canvas.toDataURL('image/png');
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );

      setCapturedDataUrl(dataUrl);
      setCapturedBlob(blob);

      const safeDate = report.date.replace(/[^\w\d-]+/g, '-');
      const filename = `thi-dua-T12-${safeDate}.png`;
      triggerDownload(dataUrl, filename);
      setCaptureMsg(
        `Đã tạo hình báo cáo (${filename}). Nếu trình duyệt chưa tự tải, bấm nút Tải xuống hoặc nhấn giữ vào ảnh bên dưới.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định';
      setCaptureMsg(`Lỗi chụp hình: ${msg}`);
    } finally {
      setIsCapturing(false);
    }
  };

  const handleShareImage = async () => {
    if (!capturedBlob || !report) return;
    const safeDate = report.date.replace(/[^\w\d-]+/g, '-');
    const file = new File([capturedBlob], `thi-dua-T12-${safeDate}.png`, {
      type: 'image/png',
    });

    if (
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          title: `Thi đua T12/2026 – Văn Nhẩn-9363 (${report.date})`,
          text: `Báo cáo thi đua Thủy hải sản & Trứng đến ngày ${report.date}`,
          files: [file],
        });
      } catch {
        // User cancelled native share
      }
    }
  };

  const handleCopyZalo = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(buildZaloSummary(report));
      setCopiedZalo(true);
      setTimeout(() => setCopiedZalo(false), 2200);
    } catch {
      setErrorMsg('Trình duyệt không hỗ trợ sao chép tự động.');
    }
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setErrorMsg('Không thể sao chép liên kết.');
    }
  };

  const canNativeShareFile = useMemo(() => {
    if (!capturedBlob || typeof navigator === 'undefined') return false;
    try {
      const f = new File([capturedBlob], 'report.png', { type: 'image/png' });
      return (
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [f] })
      );
    } catch {
      return false;
    }
  }, [capturedBlob]);

  const filterCounts = useMemo(() => {
    if (!computed) return { all: 0, prize: 0, qualified: 0, unqualified: 0 };
    return {
      all: computed.list.length,
      prize: computed.list.filter((r) => r.money > 0).length,
      qualified: computed.list.filter((r) => r.ok).length,
      unqualified: computed.list.filter((r) => !r.ok).length,
    };
  }, [computed]);

  const formattedUpdateTime = useMemo(
    () => formatDateTimeVi(report?.updatedAt),
    [report?.updatedAt]
  );

  return (
    <div className="min-h-screen bg-[#F6F8F6] text-[#16221A] dark:bg-[#0D130F] dark:text-[#E7EFE9]">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            void handleFile(file);
            e.target.value = '';
          }
        }}
      />

      <TopBar onPickFile={openFilePicker} />

      <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8">
        {/* Hero & Utility Toolbar */}
        <section id="tong-quan" className="scroll-mt-20">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#566A5C] dark:text-[#9BB0A1]">
                <span>Khu vực Văn Nhẩn-9363</span>
                <span aria-hidden="true">·</span>
                <span>21 Siêu thị</span>
                <span aria-hidden="true">·</span>
                <span>Tháng 12/2026</span>
                {formattedUpdateTime && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#166534] dark:text-[#4ADE80]">
                      Cập nhật: {formattedUpdateTime}
                    </span>
                  </>
                )}
              </div>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-balance text-[#16221A] sm:text-3xl dark:text-[#F0F7F2]">
                Thi đua Thủy hải sản &amp; Trứng
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4A5D50] dark:text-[#A3B5A8]">
                Điều kiện xét giải: % bán được TB Cá + Trứng &gt; 96,0% và Doanh thu T12 dự kiến &gt; Doanh thu T11 (áp dụng cho cả Giải Tăng trưởng và Giải % Bán được cao nhất).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DD] bg-white px-3 py-2 text-xs font-semibold text-[#2D3E33] transition-colors hover:bg-[#EEF3EE] whitespace-nowrap shrink-0 cursor-pointer dark:border-[#2B3B30] dark:bg-[#141E17] dark:text-[#D5E2D9] dark:hover:bg-[#1D2B21]"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Link2 className="h-3.5 w-3.5" />}
                <span>{copiedLink ? 'Đã chép link web' : 'Chia sẻ link web'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DD] bg-white px-3 py-2 text-xs font-semibold text-[#2D3E33] transition-colors hover:bg-[#EEF3EE] whitespace-nowrap shrink-0 cursor-pointer dark:border-[#2B3B30] dark:bg-[#141E17] dark:text-[#D5E2D9] dark:hover:bg-[#1D2B21]"
              >
                {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{isDark ? 'Giao diện sáng' : 'Giao diện tối'}</span>
              </button>
            </div>
          </div>

          {/* Feedback / Action Bar */}
          {(errorMsg || statusMsg || report) && (
            <div className="mt-5 flex flex-col gap-3 rounded-xl border border-[#DCE5DD] bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#243228] dark:bg-[#141E17]">
              <div className="min-w-0 text-sm">
                {errorMsg ? (
                  <p className="font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">{errorMsg}</p>
                ) : report?.isSample ? (
                  <p className="font-medium text-[#B45309] dark:text-[#FBBF24]">
                    Đang hiển thị dữ liệu mẫu ({report.date}) để xem thử.
                  </p>
                ) : statusMsg ? (
                  <p className="font-medium text-[#166534] dark:text-[#4ADE80]">{statusMsg}</p>
                ) : report ? (
                  <p className="text-[#4A5D50] dark:text-[#A3B5A8]">
                    Dữ liệu đang hiển thị: ngày{' '}
                    <span className="font-mono font-semibold text-[#16221A] dark:text-[#ECF4EE]">
                      {report.date}
                    </span>
                    {formattedUpdateTime && (
                      <>
                        {' '}
                        · Cập nhật gần nhất lúc{' '}
                        <span className="font-mono font-semibold text-[#166534] dark:text-[#4ADE80]">
                          {formattedUpdateTime}
                        </span>
                      </>
                    )}
                    .
                  </p>
                ) : null}
              </div>

              {report && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {localOverrideReport && (sharedReport || githubFallbackReport) && (
                    <button
                      type="button"
                      onClick={handleBackToShared}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DD] bg-[#F9FBF9] px-3 py-2 text-xs font-semibold text-[#2D3E33] transition-colors hover:bg-[#EEF3EE] whitespace-nowrap shrink-0 cursor-pointer dark:border-[#2B3B30] dark:bg-[#0F1712] dark:text-[#D5E2D9] dark:hover:bg-[#1D2B21]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Về dữ liệu đã lưu</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleCapturePng}
                    disabled={isCapturing}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#14532D] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer dark:bg-[#22C55E] dark:text-[#09140C] dark:hover:bg-[#4ADE80]"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>{isCapturing ? 'Đang chụp...' : 'Chụp hình báo cáo'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyZalo}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DD] bg-[#F9FBF9] px-3 py-2 text-xs font-semibold text-[#2D3E33] transition-colors hover:bg-[#EEF3EE] whitespace-nowrap shrink-0 cursor-pointer dark:border-[#2B3B30] dark:bg-[#0F1712] dark:text-[#D5E2D9] dark:hover:bg-[#1D2B21]"
                  >
                    {copiedZalo ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedZalo ? 'Đã chép tin Zalo' : 'Chép tóm tắt Zalo'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Screenshot Preview Box */}
          {(captureMsg || capturedDataUrl) && (
            <div className="mt-4 rounded-xl border border-[#DCE5DD] bg-white p-4 dark:border-[#243228] dark:bg-[#141E17]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-medium text-[#4A5D50] dark:text-[#A3B5A8]">
                  {captureMsg}
                </p>
                {capturedDataUrl && report && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        triggerDownload(
                          capturedDataUrl,
                          `thi-dua-T12-${report.date.replace(/[^\w\d-]+/g, '-')}.png`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#14532D] whitespace-nowrap shrink-0 cursor-pointer dark:bg-[#22C55E] dark:text-[#09140C]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Tải ảnh PNG</span>
                    </button>
                    {canNativeShareFile && (
                      <button
                        type="button"
                        onClick={handleShareImage}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DD] bg-[#F9FBF9] px-3 py-1.5 text-xs font-semibold text-[#2D3E33] hover:bg-[#EEF3EE] whitespace-nowrap shrink-0 cursor-pointer dark:border-[#2B3B30] dark:bg-[#0F1712] dark:text-[#D5E2D9]"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Chia sẻ ảnh</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
              {capturedDataUrl && (
                <div className="mt-3 overflow-hidden rounded-lg border border-[#DCE5DD] dark:border-[#2B3B30]">
                  <img
                    src={capturedDataUrl}
                    alt="Ảnh báo cáo thi đua Thủy hải sản và Trứng"
                    className="block w-full h-auto"
                  />
                </div>
              )}
            </div>
          )}
        </section>

        {/* Loading State vs Empty State vs Loaded Dashboard */}
        {isLoadingShared && !report ? (
          <section className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-20 animate-pulse rounded-xl border border-[#DCE5DD] bg-white p-4 dark:border-[#243228] dark:bg-[#141E17]"
                />
              ))}
            </div>
            <div className="h-64 animate-pulse rounded-xl border border-[#DCE5DD] bg-white dark:border-[#243228] dark:bg-[#141E17]" />
          </section>
        ) : !report || !computed ? (
          <section className="mt-6 rounded-xl border border-[#DCE5DD] bg-white p-8 text-center dark:border-[#243228] dark:bg-[#141E17]">
            <h2 className="text-lg font-bold text-[#16221A] dark:text-[#ECF4EE]">
              Máy chủ dùng chung chưa có dữ liệu
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-[#4A5D50] dark:text-[#A3B5A8]">
              Bạn chỉ cần tải file Excel báo cáo <span className="font-mono text-xs">LÃI GỘP - SẢN LƯỢNG NH FRESH (.xlsx)</span> lên 1 lần — dữ liệu sẽ được lưu lại trên máy chủ để tất cả mọi người mở link trang web đều xem được ngay mà không cần tải file nữa.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={openFilePicker}
                className="inline-flex items-center gap-2 rounded-lg bg-[#166534] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#14532D] whitespace-nowrap shrink-0 cursor-pointer dark:bg-[#22C55E] dark:text-[#09140C] dark:hover:bg-[#4ADE80]"
              >
                <Upload className="h-4 w-4" />
                <span>Tải file Excel lên</span>
              </button>
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-2 rounded-lg border border-[#DCE5DD] bg-[#F9FBF9] px-4 py-2.5 text-sm font-semibold text-[#2D3E33] transition-colors hover:bg-[#EEF3EE] whitespace-nowrap shrink-0 cursor-pointer dark:border-[#2B3B30] dark:bg-[#0F1712] dark:text-[#D5E2D9] dark:hover:bg-[#1D2B21]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Xem thử với dữ liệu mẫu</span>
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* 5 KPI Cards */}
            <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <div className="rounded-xl border border-[#DCE5DD] bg-white p-4 dark:border-[#243228] dark:bg-[#141E17]">
                <div className="text-xs font-medium text-[#566A5C] dark:text-[#9BB0A1]">
                  Số liệu đến ngày
                </div>
                <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-[#16221A] dark:text-[#F0F7F2]">
                  {report.date}
                </div>
                {formattedUpdateTime && (
                  <div className="mt-1 font-mono text-[11px] tabular-nums text-[#566A5C] dark:text-[#899E90]">
                    Cập nhật: {formattedUpdateTime}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[#DCE5DD] bg-white p-4 dark:border-[#243228] dark:bg-[#141E17]">
                <div className="text-xs font-medium text-[#566A5C] dark:text-[#9BB0A1]">
                  Tiền thưởng đang giữ
                </div>
                <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-[#166534] dark:text-[#4ADE80]">
                  {formatVnd(computed.totalMoney)}đ
                </div>
              </div>

              <div className="rounded-xl border border-[#DCE5DD] bg-white p-4 dark:border-[#243228] dark:bg-[#141E17]">
                <div className="text-xs font-medium text-[#566A5C] dark:text-[#9BB0A1]">
                  ST đạt ĐK1 / ĐK2
                </div>
                <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-[#16221A] dark:text-[#F0F7F2]">
                  {computed.passK1Count} / {computed.passK2Count}
                </div>
              </div>

              <div className="rounded-xl border border-[#DCE5DD] bg-white p-4 dark:border-[#243228] dark:bg-[#141E17]">
                <div className="text-xs font-medium text-[#566A5C] dark:text-[#9BB0A1]">
                  ST đủ cả 2 điều kiện
                </div>
                <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-[#16221A] dark:text-[#F0F7F2]">
                  {computed.passBothCount} / {computed.list.length}
                </div>
              </div>

              <div className="col-span-2 rounded-xl border border-[#DCE5DD] bg-white p-4 sm:col-span-1 dark:border-[#243228] dark:bg-[#141E17]">
                <div className="text-xs font-medium text-[#566A5C] dark:text-[#9BB0A1]">
                  TB %bán được khu vực
                </div>
                <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-[#16221A] dark:text-[#F0F7F2]">
                  {formatPct(computed.avgSellThrough)}
                </div>
              </div>
            </section>

            {/* Current Prize Holders */}
            <section id="co-cau-giai" className="mt-8 scroll-mt-20">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-bold text-[#16221A] dark:text-[#ECF4EE]">
                  Ai đang giữ giải
                </h2>
                <span className="text-xs text-[#566A5C] dark:text-[#9BB0A1]">
                  6 giải Tăng trưởng · 2 giải % Bán được (đều phải đạt đủ 2 ĐK)
                </span>
              </div>

              <div className="mt-3 overflow-x-auto rounded-xl border border-[#DCE5DD] bg-white dark:border-[#243228] dark:bg-[#141E17]">
                <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-[#166534] text-xs font-semibold text-white dark:bg-[#1E462A] dark:text-[#E7EFE9]">
                      <th className="px-4 py-2.5">Giải thưởng</th>
                      <th className="px-4 py-2.5 text-right">Mức thưởng</th>
                      <th className="px-4 py-2.5">Siêu thị đang giữ</th>
                      <th className="px-4 py-2.5 text-right">Chỉ số đạt được</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6EDE7] dark:divide-[#243228]">
                    {computed.prizeSlots.map((slot) => (
                      <tr
                        key={slot.label}
                        className="hover:bg-[#F7FAF7] dark:hover:bg-[#19261D]"
                      >
                        <td className="px-4 py-2.5 font-semibold text-[#16221A] dark:text-[#ECF4EE]">
                          {slot.label}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#3C4E42] dark:text-[#C4D6C9]">
                          {formatVnd(slot.amount)}đ
                        </td>
                        <td className="px-4 py-2.5">
                          {slot.winner ? (
                            <button
                              type="button"
                              onClick={() => setSelectedStoreMst(slot.winner!.mst)}
                              className="text-left font-semibold text-[#166534] underline-offset-2 hover:underline cursor-pointer dark:text-[#4ADE80]"
                            >
                              {slot.winner.ten}
                            </button>
                          ) : (
                            <span className="italic text-[#7B8F81] dark:text-[#6D8274]">
                              chưa có
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium text-[#166534] dark:text-[#4ADE80]">
                          {slot.winner
                            ? slot.type === 'sell'
                              ? `TB ${formatPct(slot.winner.avg)}`
                              : `Tăng trưởng ${formatSignedPct(slot.winner.g)}`
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Detailed Leaderboard */}
            <section id="bang-xep-hang" className="mt-8 scroll-mt-20">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#16221A] dark:text-[#ECF4EE]">
                    Bảng xếp hạng chi tiết
                  </h2>
                  <p className="mt-0.5 text-xs text-[#566A5C] dark:text-[#9BB0A1]">
                    Hiển thị {filteredAndSortedRows.length} / {computed.list.length} siêu thị · Bấm vào tên siêu thị để xem chi tiết mục tiêu &amp; số cần bán mỗi ngày
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  {/* Segmented Filter Controls */}
                  <div
                    role="group"
                    aria-label="Lọc trạng thái siêu thị"
                    className="flex flex-wrap items-center gap-1 rounded-lg bg-[#E9EFEA] p-1 dark:bg-[#19241D]"
                  >
                    {(
                      [
                        ['all', `Tất cả (${filterCounts.all})`],
                        ['prize', `Giữ giải (${filterCounts.prize})`],
                        ['qualified', `Đủ 2 ĐK (${filterCounts.qualified})`],
                        ['unqualified', `Chưa đạt (${filterCounts.unqualified})`],
                      ] as [FilterMode, string][]
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setFilterMode(mode)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          filterMode === mode
                            ? 'bg-white text-[#16221A] shadow-xs dark:bg-[#27382D] dark:text-[#F0F7F2]'
                            : 'text-[#4A5D50] hover:text-[#16221A] dark:text-[#9BB0A1] dark:hover:text-[#F0F7F2]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Search */}
                  <div className="relative w-full sm:w-56">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7F71]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm siêu thị / MST..."
                      aria-label="Tìm siêu thị hoặc mã siêu thị trong bảng xếp hạng"
                      className="w-full rounded-lg border border-[#DCE5DD] bg-white py-1.5 pl-9 pr-3 text-sm text-[#16221A] placeholder:text-[#7B8F81] focus:border-[#166534] focus:outline-none dark:border-[#2B3B30] dark:bg-[#141E17] dark:text-[#ECF4EE] dark:focus:border-[#4ADE80]"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-3 overflow-x-auto rounded-xl border border-[#DCE5DD] bg-white dark:border-[#243228] dark:bg-[#141E17]">
                <table className="w-full min-w-[1040px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="bg-[#166534] text-xs font-semibold text-white dark:bg-[#1E462A] dark:text-[#E7EFE9]">
                      <th className="px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => handleSortClick('name')}
                          className="inline-flex items-center gap-1 hover:underline whitespace-nowrap cursor-pointer"
                        >
                          <span>Siêu thị</span>
                          <ArrowUpDown className="h-3 w-3 opacity-80" />
                        </button>
                      </th>
                      <th className="px-2 py-2.5 text-right whitespace-nowrap">%Cá</th>
                      <th className="px-2 py-2.5 text-right whitespace-nowrap">%Trứng</th>
                      <th className="px-2 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSortClick('avg')}
                          className="inline-flex items-center gap-1 hover:underline whitespace-nowrap cursor-pointer"
                        >
                          <span>TB</span>
                          <ArrowUpDown className="h-3 w-3 opacity-80" />
                        </button>
                      </th>
                      <th className="px-2 py-2.5 text-center whitespace-nowrap">ĐK1</th>
                      <th className="px-2.5 py-2.5 text-right whitespace-nowrap">DT T11 (đ)</th>
                      <th className="px-2.5 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSortClick('t12')}
                          className="inline-flex items-center gap-1 hover:underline whitespace-nowrap cursor-pointer"
                        >
                          <span>DT T12 dự kiến (đ)</span>
                          <ArrowUpDown className="h-3 w-3 opacity-80" />
                        </button>
                      </th>
                      <th className="px-2.5 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSortClick('growth')}
                          className="inline-flex items-center gap-1 hover:underline whitespace-nowrap cursor-pointer"
                        >
                          <span>Tăng trưởng</span>
                          <ArrowUpDown className="h-3 w-3 opacity-80" />
                        </button>
                      </th>
                      <th className="px-2 py-2.5 text-center whitespace-nowrap">ĐK2</th>
                      <th className="px-2 py-2.5 text-center whitespace-nowrap">Hạng TT</th>
                      <th className="px-2 py-2.5 text-center whitespace-nowrap">Hạng %BĐ</th>
                      <th className="px-2.5 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSortClick('default')}
                          className="inline-flex items-center gap-1 hover:underline whitespace-nowrap cursor-pointer"
                        >
                          <span>Thưởng (đ)</span>
                          <ArrowUpDown className="h-3 w-3 opacity-80" />
                        </button>
                      </th>
                      <th className="px-3 py-2.5 min-w-[230px]">Đánh giá</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6EDE7] dark:divide-[#243228]">
                    {filteredAndSortedRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={13}
                          className="px-4 py-10 text-center text-sm text-[#566A5C] dark:text-[#9BB0A1]"
                        >
                          Không có siêu thị nào phù hợp với bộ lọc hiện tại.
                        </td>
                      </tr>
                    ) : (
                      filteredAndSortedRows.map((x: CalculatedStoreRow) => (
                        <tr
                          key={x.mst}
                          className={
                            x.money > 0
                              ? 'bg-[#FEF3C7]/75 hover:bg-[#FEF3C7] dark:bg-[#3A2F0E]/65 dark:hover:bg-[#3A2F0E]/85'
                              : 'hover:bg-[#F7FAF7] dark:hover:bg-[#19261D]'
                          }
                        >
                          <td className="px-3 py-2 align-top">
                            <button
                              type="button"
                              onClick={() => setSelectedStoreMst(x.mst)}
                              className="text-left font-semibold text-[#166534] underline-offset-2 hover:underline cursor-pointer dark:text-[#4ADE80]"
                            >
                              {x.ten}
                            </button>
                            <div className="font-mono text-[11px] tabular-nums text-[#6B7F71] dark:text-[#899E90]">
                              MST {x.mst}
                            </div>
                          </td>
                          <td className="px-2 py-2 text-right align-top font-mono tabular-nums whitespace-nowrap">
                            {formatPct(x.c, 0)}
                          </td>
                          <td className="px-2 py-2 text-right align-top font-mono tabular-nums whitespace-nowrap">
                            {formatPct(x.t, 0)}
                          </td>
                          <td className="px-2 py-2 text-right align-top font-mono font-semibold tabular-nums whitespace-nowrap">
                            {formatPct(x.avg)}
                          </td>
                          <td
                            className={`px-2 py-2 text-center align-top font-semibold whitespace-nowrap ${
                              x.k1
                                ? 'bg-[#DCFCE7] text-[#166534] dark:bg-[#1B3F28] dark:text-[#86EFAC]'
                                : 'bg-[#FEE2E2] text-[#991B1B] dark:bg-[#4B2023] dark:text-[#FCA5A5]'
                            }`}
                          >
                            {x.k1 ? 'Đạt' : 'Chưa'}
                          </td>
                          <td className="px-2.5 py-2 text-right align-top font-mono tabular-nums whitespace-nowrap">
                            {formatVnd(x.t11)}
                          </td>
                          <td className="px-2.5 py-2 text-right align-top font-mono tabular-nums whitespace-nowrap">
                            {formatVnd(x.t12)}
                          </td>
                          <td
                            className={`px-2.5 py-2 text-right align-top font-mono font-semibold tabular-nums whitespace-nowrap ${
                              x.g >= 0
                                ? 'text-[#166534] dark:text-[#4ADE80]'
                                : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                            }`}
                          >
                            {formatSignedPct(x.g)}
                          </td>
                          <td
                            className={`px-2 py-2 text-center align-top font-semibold whitespace-nowrap ${
                              x.k2
                                ? 'bg-[#DCFCE7] text-[#166534] dark:bg-[#1B3F28] dark:text-[#86EFAC]'
                                : 'bg-[#FEE2E2] text-[#991B1B] dark:bg-[#4B2023] dark:text-[#FCA5A5]'
                            }`}
                          >
                            {x.k2 ? 'Đạt' : 'Chưa'}
                          </td>
                          <td className="px-2 py-2 text-center align-top font-mono tabular-nums">
                            {x.hg ?? '–'}
                          </td>
                          <td className="px-2 py-2 text-center align-top font-mono tabular-nums">
                            {x.hb}
                          </td>
                          <td className="px-2.5 py-2 text-right align-top font-mono font-bold tabular-nums whitespace-nowrap text-[#166534] dark:text-[#4ADE80]">
                            {x.money > 0 ? formatVnd(x.money) : ''}
                          </td>
                          <td className="px-3 py-2 align-top text-xs leading-relaxed text-[#2D3E33] dark:text-[#D5E2D9]">
                            {x.note}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <p className="mt-2.5 text-xs text-[#566A5C] dark:text-[#9BB0A1]">
                DT T12 là số dự kiến = DT T11 × (1 + %±DT so T11 trong báo cáo), tính riêng Cá và Trứng. Tăng trưởng xếp hạng theo %. %bán được là lũy kế từ đầu tháng.
              </p>
            </section>

            {/* Offscreen 1160px Report Snapshot Renderer */}
            <SnapshotSheet report={report} snapshotRef={snapshotRef} isDark={isDark} />

            {/* Store Detail Modal */}
            <StoreDetailModal
              store={selectedStore}
              report={report}
              summary={computed}
              onClose={() => setSelectedStoreMst(null)}
            />
          </>
        )}

        {/* Baseline Targets & Rules */}
        <BaselineAndRules
          onSelectStoreMst={report ? (mst) => setSelectedStoreMst(mst) : undefined}
        />

        {/* Upload Excel Dropzone at bottom of page (open to everyone, auto-overwrites latest shared data) */}
        <section id="tai-file" className="mt-10 scroll-mt-20 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-[#16221A] dark:text-[#ECF4EE]">
                Cập nhật file báo cáo ngày
              </h2>
              <p className="mt-0.5 text-xs text-[#566A5C] dark:text-[#9BB0A1]">
                Ai cũng có thể tải file Excel mới lên — dữ liệu mới sẽ tự động ghi đè lên dữ liệu cũ để mọi người cùng xem ngay.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!report && (
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DD] bg-white px-3 py-2 text-xs font-semibold text-[#2D3E33] hover:bg-[#EEF3EE] whitespace-nowrap shrink-0 cursor-pointer dark:border-[#2B3B30] dark:bg-[#141E17] dark:text-[#D5E2D9] dark:hover:bg-[#1D2B21]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Xem dữ liệu mẫu</span>
                </button>
              )}

              {report && !report.isSample && (
                <button
                  type="button"
                  onClick={handleDownloadJsonData}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DD] bg-white px-3 py-2 text-xs font-semibold text-[#2D3E33] hover:bg-[#EEF3EE] whitespace-nowrap shrink-0 cursor-pointer dark:border-[#2B3B30] dark:bg-[#141E17] dark:text-[#D5E2D9] dark:hover:bg-[#1D2B21]"
                >
                  <FileJson className="h-3.5 w-3.5" />
                  <span>Tải file data (latest-report.json)</span>
                </button>
              )}
            </div>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={openFilePicker}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openFilePicker();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534] ${
              isDragging
                ? 'border-[#166534] bg-[#DCFCE7]/60 dark:border-[#4ADE80] dark:bg-[#193322]'
                : 'border-[#B9CBBF] bg-white hover:border-[#166534] hover:bg-[#F9FBF9] dark:border-[#2F4235] dark:bg-[#141E17] dark:hover:border-[#4ADE80] dark:hover:bg-[#18241C]'
            }`}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#EAF4EC] text-[#166534] dark:bg-[#1E3525] dark:text-[#4ADE80]">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#16221A] dark:text-[#ECF4EE]">
              {isParsing
                ? 'Đang phân tích dữ liệu báo cáo...'
                : isSavingShared
                  ? 'Đang lưu và ghi đè dữ liệu mới...'
                  : 'Kéo thả file báo cáo “LÃI GỘP - SẢN LƯỢNG NH FRESH” (.xlsx) vào đây'}
            </p>
            <p className="mt-1 text-xs text-[#566A5C] dark:text-[#9BB0A1]">
              Bấm chọn file để tải lên và cập nhật tự động cho tất cả mọi người (không cần đăng nhập)
            </p>
          </div>
        </section>
      </main>

      <footer className="mt-12 border-t border-[#DCE5DD] py-6 text-center text-xs text-[#566A5C] dark:border-[#243228] dark:text-[#899E90]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          Thi đua Thủy hải sản &amp; Trứng Tháng 12/2026 · Khu vực Văn Nhẩn-9363
          {formattedUpdateTime ? ` · Cập nhật gần nhất: ${formattedUpdateTime}` : ''}
        </div>
      </footer>
    </div>
  );
}
