import { useEffect } from 'react';
import { X } from 'lucide-react';
import {
  formatPct,
  formatSignedPct,
  formatVnd,
  parseReportDays,
  SELL_THROUGH_THRESHOLD,
  type CalculatedStoreRow,
  type LeaderboardSummary,
  type ParsedReport,
} from '../lib/competition';

interface StoreDetailModalProps {
  store: CalculatedStoreRow | null;
  report: ParsedReport;
  summary: LeaderboardSummary;
  onClose: () => void;
}

export function StoreDetailModal({
  store,
  report,
  summary,
  onClose,
}: StoreDetailModalProps) {
  useEffect(() => {
    if (!store) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [store, onClose]);

  if (!store) return null;

  const { daysElapsed, remainingDays, totalDays, isEstimatedDate } = parseReportDays(
    report.date
  );

  // Thực hiện lũy kế ước tính theo tiến độ số ngày đã bán trong T12 (tổng 31 ngày)
  const progressRatio = daysElapsed / totalDays;
  const caActualMTD = store.caT12 * progressRatio;
  const trungActualMTD = store.trungT12 * progressRatio;
  const actualMTD = store.t12 * progressRatio;
  const dailyActual = store.t12 / totalDays;

  const diffCaT11 = store.caT12 - store.caT11;
  const diffTrungT11 = store.trungT12 - store.trungT11;
  const diffT11 = store.t12 - store.t11;

  // Mốc có giải Tăng trưởng (Top 6): nếu chưa đủ 6 ST đạt 2 ĐK thì chỉ cần vượt T11 (+1đ); ngược lại cần >= Top 6
  const hasFullTop6 = summary.eligibleGrowthCount >= 6 && summary.top6GrowthThreshold !== null;
  const top6Growth = hasFullTop6 ? (summary.top6GrowthThreshold as number) : 0;
  const targetTop6Rev = hasFullTop6 ? store.t11 * (1 + top6Growth) : store.t11 + 1;

  const top1Growth = summary.top1GrowthThreshold ?? 0;
  const targetTop1Rev =
    summary.top1GrowthThreshold !== null ? store.t11 * (1 + top1Growth) : store.t11 + 1;

  const calcRemainingPlan = (targetMonthlyRev: number) => {
    const gapMonthly = targetMonthlyRev - store.t12;
    const remainingTotalNeeded = Math.max(0, targetMonthlyRev - actualMTD);
    if (remainingDays <= 0) {
      return {
        gapMonthly,
        dailyTotalNeeded: 0,
        dailyExtraNeeded: 0,
      };
    }
    return {
      gapMonthly,
      dailyTotalNeeded: remainingTotalNeeded / remainingDays,
      dailyExtraNeeded: Math.max(0, gapMonthly / remainingDays),
    };
  };

  const dk2Plan = calcRemainingPlan(store.t11 + 1);
  const top6Plan = calcRemainingPlan(targetTop6Rev);
  const top1Plan = calcRemainingPlan(targetTop1Rev);

  const missingPctDk1 = Math.max(0, SELL_THROUGH_THRESHOLD - store.avg);
  const silverGapPct =
    summary.silverSellThreshold !== null ? summary.silverSellThreshold - store.avg : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="store-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#DCE5DD] bg-white shadow-xl dark:border-[#2B3B30] dark:bg-[#141E17]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#E6EDE7] bg-white px-5 py-4 sm:px-6 dark:border-[#243228] dark:bg-[#141E17]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#566A5C] dark:text-[#9BB0A1]">
              <span className="font-mono">MST {store.mst}</span>
              <span aria-hidden="true">·</span>
              <span>
                Số liệu đến {report.date} ({daysElapsed}/{totalDays} ngày)
              </span>
              <span aria-hidden="true">·</span>
              <span>Còn {remainingDays} ngày</span>
            </div>
            <h2
              id="store-detail-title"
              className="mt-1 text-lg font-bold text-[#16221A] sm:text-xl dark:text-[#F0F7F2]"
            >
              {store.ten}
            </h2>
            {store.prize.length > 0 ? (
              <p className="mt-0.5 text-xs font-semibold text-[#166534] dark:text-[#4ADE80]">
                Đang giữ: {store.prize.join(' + ')} ({formatVnd(store.money)}đ)
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-[#566A5C] dark:text-[#9BB0A1]">
                {store.ok
                  ? `Đạt đủ 2 ĐK · Hạng ${store.hg ?? '–'} tăng trưởng · Hạng ${store.hb} %BĐ`
                  : `Chưa đủ 2 ĐK · Hạng ${store.hb}/21 %BĐ`}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết siêu thị"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE5DD] text-[#4A5D50] transition-colors hover:bg-[#EEF3EE] hover:text-[#16221A] shrink-0 cursor-pointer dark:border-[#2B3B30] dark:text-[#A3B5A8] dark:hover:bg-[#1E2C22] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          {/* 4 Summary Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[#E6EDE7] bg-[#F9FBF9] p-3.5 dark:border-[#243228] dark:bg-[#0F1712]">
              <div className="text-xs text-[#566A5C] dark:text-[#9BB0A1]">Mục tiêu cần bán (T11)</div>
              <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#16221A] dark:text-[#F0F7F2]">
                {formatVnd(store.t11)}đ
              </div>
              <div className="mt-0.5 font-mono text-[11px] tabular-nums text-[#6B7F71] dark:text-[#899E90]">
                TB {formatVnd(store.t11 / totalDays)}đ/ngày
              </div>
            </div>

            <div className="rounded-lg border border-[#E6EDE7] bg-[#F9FBF9] p-3.5 dark:border-[#243228] dark:bg-[#0F1712]">
              <div className="text-xs text-[#566A5C] dark:text-[#9BB0A1]">
                Thực hiện lũy kế ({daysElapsed} ngày)
              </div>
              <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#16221A] dark:text-[#F0F7F2]">
                {formatVnd(actualMTD)}đ
              </div>
              <div className="mt-0.5 font-mono text-[11px] tabular-nums text-[#6B7F71] dark:text-[#899E90]">
                TB {formatVnd(dailyActual)}đ/ngày
              </div>
            </div>

            <div className="rounded-lg border border-[#E6EDE7] bg-[#F9FBF9] p-3.5 dark:border-[#243228] dark:bg-[#0F1712]">
              <div className="text-xs text-[#566A5C] dark:text-[#9BB0A1]">Dự kiến cả tháng T12</div>
              <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#16221A] dark:text-[#F0F7F2]">
                {formatVnd(store.t12)}đ
              </div>
              <div
                className={`mt-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                  store.g >= 0
                    ? 'text-[#166534] dark:text-[#4ADE80]'
                    : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                }`}
              >
                {formatSignedPct(store.g)} so với T11
              </div>
            </div>

            <div className="rounded-lg border border-[#E6EDE7] bg-[#F9FBF9] p-3.5 dark:border-[#243228] dark:bg-[#0F1712]">
              <div className="text-xs text-[#566A5C] dark:text-[#9BB0A1]">
                {diffT11 >= 0 ? 'Đang vượt mốc T11' : 'Còn thiếu mốc T11'}
              </div>
              <div
                className={`mt-1 font-mono text-base font-bold tabular-nums ${
                  diffT11 >= 0
                    ? 'text-[#166534] dark:text-[#4ADE80]'
                    : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                }`}
              >
                {diffT11 >= 0 ? '+' : '−'}
                {formatVnd(Math.abs(diffT11))}đ
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[#566A5C] dark:text-[#9BB0A1]">
                ĐK2: {store.k2 ? 'Đạt' : 'Chưa đạt'} · ĐK1: {store.k1 ? 'Đạt' : 'Chưa đạt'}
              </div>
            </div>
          </div>

          {/* Breakdown by Cá & Trứng */}
          <div>
            <h3 className="text-sm font-bold text-[#16221A] dark:text-[#ECF4EE]">
              Chi tiết theo nhóm hàng (Cá &amp; Trứng)
            </h3>
            <div className="mt-2 overflow-x-auto rounded-lg border border-[#E6EDE7] dark:border-[#243228]">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="bg-[#F2F6F3] font-semibold text-[#3C4E42] dark:bg-[#1B281F] dark:text-[#C4D6C9]">
                    <th className="px-3 py-2">Nhóm hàng</th>
                    <th className="px-3 py-2 text-right">Mục tiêu T11</th>
                    <th className="px-3 py-2 text-right">Lũy kế ({daysElapsed} ngày)</th>
                    <th className="px-3 py-2 text-right">Dự kiến T12</th>
                    <th className="px-3 py-2 text-right">Thiếu / Vượt T11</th>
                    <th className="px-3 py-2 text-right">% Bán được</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3EE] dark:divide-[#243228]">
                  <tr>
                    <td className="px-3 py-2 font-medium text-[#16221A] dark:text-[#ECF4EE]">
                      Thủy hải sản (Cá)
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatVnd(store.caT11)}đ
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatVnd(caActualMTD)}đ
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatVnd(store.caT12)}đ
                    </td>
                    <td
                      className={`px-3 py-2 text-right font-mono font-semibold tabular-nums ${
                        diffCaT11 >= 0
                          ? 'text-[#166534] dark:text-[#4ADE80]'
                          : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                      }`}
                    >
                      {diffCaT11 >= 0 ? '+' : '−'}
                      {formatVnd(Math.abs(diffCaT11))}đ ({formatSignedPct(store.gc)})
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatPct(store.c)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-medium text-[#16221A] dark:text-[#ECF4EE]">
                      Trứng các loại
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatVnd(store.trungT11)}đ
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatVnd(trungActualMTD)}đ
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatVnd(store.trungT12)}đ
                    </td>
                    <td
                      className={`px-3 py-2 text-right font-mono font-semibold tabular-nums ${
                        diffTrungT11 >= 0
                          ? 'text-[#166534] dark:text-[#4ADE80]'
                          : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                      }`}
                    >
                      {diffTrungT11 >= 0 ? '+' : '−'}
                      {formatVnd(Math.abs(diffTrungT11))}đ ({formatSignedPct(store.gt)})
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatPct(store.t)}
                    </td>
                  </tr>
                  <tr className="bg-[#F9FBF9] font-semibold dark:bg-[#0F1712]">
                    <td className="px-3 py-2 text-[#16221A] dark:text-[#ECF4EE]">
                      Tổng Cá + Trứng
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatVnd(store.t11)}đ
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatVnd(actualMTD)}đ
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatVnd(store.t12)}đ
                    </td>
                    <td
                      className={`px-3 py-2 text-right font-mono tabular-nums ${
                        diffT11 >= 0
                          ? 'text-[#166534] dark:text-[#4ADE80]'
                          : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                      }`}
                    >
                      {diffT11 >= 0 ? '+' : '−'}
                      {formatVnd(Math.abs(diffT11))}đ ({formatSignedPct(store.g)})
                    </td>
                    <td
                      className={`px-3 py-2 text-right font-mono tabular-nums ${
                        store.k1
                          ? 'text-[#166534] dark:text-[#4ADE80]'
                          : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                      }`}
                    >
                      TB {formatPct(store.avg)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-1.5 text-[11px] text-[#566A5C] dark:text-[#9BB0A1]">
              Lũy kế được quy đổi theo tiến độ {daysElapsed}/{totalDays} ngày từ doanh thu dự kiến cả tháng T12
              {isEstimatedDate ? ' (ngày ước tính do tên file không chứa ngày)' : ''}.
            </p>
          </div>

          {/* Daily Remaining Action Plan */}
          <div>
            <h3 className="text-sm font-bold text-[#16221A] dark:text-[#ECF4EE]">
              Kế hoạch {remainingDays} ngày còn lại để đạt điều kiện &amp; có giải
            </h3>

            {/* Condition 1 note */}
            <div className="mt-2 rounded-lg border border-[#E6EDE7] bg-[#F9FBF9] px-3.5 py-2.5 text-xs dark:border-[#243228] dark:bg-[#0F1712]">
              <span className="font-semibold text-[#16221A] dark:text-[#ECF4EE]">
                1. Điều kiện % Bán được (&gt; 96,0%):{' '}
              </span>
              {store.k1 ? (
                <span className="text-[#166534] dark:text-[#4ADE80]">
                  Đang đạt {formatPct(store.avg)} (vượt ngưỡng +
                  {((store.avg - SELL_THROUGH_THRESHOLD) * 100).toFixed(1).replace('.', ',')} điểm %).
                  {silverGapPct !== null && silverGapPct > 0
                    ? ` Cần tăng thêm ${((silverGapPct) * 100).toFixed(1).replace('.', ',')} điểm % (lên ≥ ${formatPct(summary.silverSellThreshold as number)}) để vào Giải Bạc.`
                    : store.hbEligible === 1
                      ? ' Đang dẫn đầu %BĐ đủ ĐK (Giải Vàng).'
                      : store.hbEligible === 2
                        ? ' Đang giữ vị trí thứ 2 %BĐ đủ ĐK (Giải Bạc).'
                        : ''}
                </span>
              ) : (
                <span className="text-[#B91C1C] dark:text-[#FCA5A5]">
                  Hiện đạt {formatPct(store.avg)} — còn thiếu{' '}
                  {(missingPctDk1 * 100).toFixed(1).replace('.', ',')} điểm % để vượt 96,0%. Cần đẩy mạnh bán hết tồn hàng Cá &amp; Trứng trong những ngày còn lại.
                </span>
              )}
            </div>

            {/* Condition 2 & Prize daily targets */}
            <div className="mt-3 overflow-x-auto rounded-lg border border-[#E6EDE7] dark:border-[#243228]">
              <table className="w-full min-w-[560px] border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="bg-[#F2F6F3] font-semibold text-[#3C4E42] dark:bg-[#1B281F] dark:text-[#C4D6C9]">
                    <th className="px-3 py-2">Mục tiêu phấn đấu</th>
                    <th className="px-3 py-2 text-right">DT cả tháng cần đạt</th>
                    <th className="px-3 py-2 text-right">Còn thiếu / Đang vượt</th>
                    <th className="px-3 py-2 text-right">Cần bán mỗi ngày còn lại</th>
                    <th className="px-3 py-2 text-right">Bán thêm / ngày so hiện tại</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3EE] dark:divide-[#243228]">
                  {/* Milestone 1: Vượt T11 */}
                  <tr>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-[#16221A] dark:text-[#ECF4EE]">
                        Đạt ĐK2 (Vượt DT T11)
                      </div>
                      <div className="text-[11px] text-[#566A5C] dark:text-[#9BB0A1]">
                        Điều kiện bắt buộc để xét mọi giải
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      &gt; {formatVnd(store.t11)}đ
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-mono font-semibold tabular-nums ${
                        dk2Plan.gapMonthly <= 0
                          ? 'text-[#166534] dark:text-[#4ADE80]'
                          : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                      }`}
                    >
                      {dk2Plan.gapMonthly <= 0
                        ? `Vượt +${formatVnd(Math.abs(diffT11))}đ`
                        : `Thiếu ${formatVnd(dk2Plan.gapMonthly)}đ`}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {remainingDays > 0 ? `${formatVnd(dk2Plan.dailyTotalNeeded)}đ` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums">
                      {remainingDays > 0 ? (
                        dk2Plan.dailyExtraNeeded > 0 ? (
                          <span className="text-[#B91C1C] dark:text-[#FCA5A5]">
                            +{formatVnd(dk2Plan.dailyExtraNeeded)}đ
                          </span>
                        ) : (
                          <span className="text-[#166534] dark:text-[#4ADE80]">Đã vượt nhịp</span>
                        )
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>

                  {/* Milestone 2: Top 6 Growth Prize */}
                  <tr>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-[#16221A] dark:text-[#ECF4EE]">
                        Có giải Tăng trưởng (Top 6)
                      </div>
                      <div className="text-[11px] text-[#566A5C] dark:text-[#9BB0A1]">
                        {hasFullTop6
                          ? `Ngưỡng Top 6 hiện tại: ${formatSignedPct(top6Growth)} (≥ 500.000đ)`
                          : 'Chưa đủ 6 ST đạt 2 ĐK: chỉ cần đạt ĐK1 & ĐK2'}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatVnd(targetTop6Rev)}đ
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-mono font-semibold tabular-nums ${
                        top6Plan.gapMonthly <= 0
                          ? 'text-[#166534] dark:text-[#4ADE80]'
                          : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                      }`}
                    >
                      {top6Plan.gapMonthly <= 0
                        ? `Vượt +${formatVnd(Math.abs(top6Plan.gapMonthly))}đ`
                        : `Thiếu ${formatVnd(top6Plan.gapMonthly)}đ`}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {remainingDays > 0 ? `${formatVnd(top6Plan.dailyTotalNeeded)}đ` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums">
                      {remainingDays > 0 ? (
                        top6Plan.dailyExtraNeeded > 0 ? (
                          <span className="text-[#B45309] dark:text-[#FBBF24]">
                            +{formatVnd(top6Plan.dailyExtraNeeded)}đ
                          </span>
                        ) : store.ok ? (
                          <span className="text-[#166534] dark:text-[#4ADE80]">Đang giữ giải</span>
                        ) : (
                          <span className="text-[#B91C1C] dark:text-[#FCA5A5]">
                            Cần thêm ĐK1 (&gt;96%)
                          </span>
                        )
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>

                  {/* Milestone 3: Giải Nhất */}
                  {summary.top1GrowthThreshold !== null && (
                    <tr>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-[#16221A] dark:text-[#ECF4EE]">
                          Giải Nhất Tăng trưởng
                        </div>
                        <div className="text-[11px] text-[#566A5C] dark:text-[#9BB0A1]">
                          Ngưỡng Top 1 hiện tại: {formatSignedPct(top1Growth)} (2.000.000đ)
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatVnd(targetTop1Rev)}đ
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-mono font-semibold tabular-nums ${
                          top1Plan.gapMonthly <= 0
                            ? 'text-[#166534] dark:text-[#4ADE80]'
                            : 'text-[#4A5D50] dark:text-[#A3B5A8]'
                        }`}
                      >
                        {top1Plan.gapMonthly <= 0
                          ? store.hg === 1
                            ? 'Đang dẫn đầu'
                            : 'Bằng ngưỡng Top 1'
                          : `Thiếu ${formatVnd(top1Plan.gapMonthly)}đ`}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {remainingDays > 0 ? `${formatVnd(top1Plan.dailyTotalNeeded)}đ` : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums">
                        {remainingDays > 0 ? (
                          top1Plan.dailyExtraNeeded > 0 ? (
                            <span className="text-[#16221A] dark:text-[#ECF4EE]">
                              +{formatVnd(top1Plan.dailyExtraNeeded)}đ
                            </span>
                          ) : (
                            <span className="text-[#166534] dark:text-[#4ADE80]">Đang giữ Top 1</span>
                          )
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
