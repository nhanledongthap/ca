import type { RefObject } from 'react';
import {
  calculateLeaderboard,
  formatDateTimeVi,
  formatPct,
  formatSignedPct,
  formatVnd,
  type ParsedReport,
} from '../lib/competition';

interface SnapshotSheetProps {
  report: ParsedReport;
  snapshotRef: RefObject<HTMLDivElement | null>;
  isDark: boolean;
}

export function SnapshotSheet({ report, snapshotRef, isDark }: SnapshotSheetProps) {
  const {
    list,
    prizeSlots,
    totalMoney,
    avgSellThrough,
    passK1Count,
    passK2Count,
    passBothCount,
  } = calculateLeaderboard(report.rows);

  const bg = isDark ? '#121A15' : '#F6F8F6';
  const card = isDark ? '#19241D' : '#FFFFFF';
  const text = isDark ? '#E7EFE9' : '#16221A';
  const muted = isDark ? '#9BB0A1' : '#566A5C';
  const border = isDark ? '#2B3B30' : '#D5E0D6';
  const pri = isDark ? '#4ADE80' : '#166534';
  const priText = isDark ? '#0B160F' : '#FFFFFF';
  const okBg = isDark ? '#1B3F28' : '#DCFCE7';
  const okTx = isDark ? '#86EFAC' : '#166534';
  const noBg = isDark ? '#4B2023' : '#FEE2E2';
  const noTx = isDark ? '#FCA5A5' : '#991B1B';
  const goldBg = isDark ? '#3F3310' : '#FEF3C7';

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        left: '-12000px',
        top: 0,
        width: '1160px',
        pointerEvents: 'none',
        zIndex: -1,
      }}
    >
      <div
        ref={snapshotRef}
        style={{
          width: '1160px',
          backgroundColor: bg,
          color: text,
          padding: '24px',
          fontFamily: '"Plus Jakarta Sans", Arial, sans-serif',
          fontSize: '13px',
          lineHeight: '1.45',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ marginBottom: '16px' }}>
          <h1
            style={{
              margin: '0 0 4px 0',
              fontSize: '22px',
              fontWeight: 700,
              color: pri,
            }}
          >
            Thi đua Thủy hải sản &amp; Trứng – Tháng 12/2026
          </h1>
          <div style={{ color: muted, fontSize: '13px' }}>
            Khu vực Văn Nhẩn-9363 · Điều kiện: %bán được TB Cá+Trứng &gt; 96% và doanh thu T12 &gt; T11
            {report.updatedAt ? ` · Cập nhật lúc: ${formatDateTimeVi(report.updatedAt)}` : ''}
            {report.isSample ? ' · Dữ liệu minh họa' : ''}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
            gap: '12px',
            marginBottom: '20px',
          }}
        >
          {[
            ['Số liệu đến ngày', report.date],
            ['Tiền thưởng đang giữ', `${formatVnd(totalMoney)}đ`],
            ['ST đạt ĐK1 / ĐK2', `${passK1Count} / ${passK2Count}`],
            ['ST đủ cả 2 điều kiện', `${passBothCount} / ${list.length}`],
            ['TB %bán được khu vực', formatPct(avgSellThrough)],
          ].map(([label, val]) => (
            <div
              key={label}
              style={{
                backgroundColor: card,
                border: `1px solid ${border}`,
                borderRadius: '10px',
                padding: '12px 14px',
              }}
            >
              <div style={{ fontSize: '12px', color: muted, marginBottom: '4px' }}>{label}</div>
              <div style={{ fontSize: '20px', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                {val}
              </div>
            </div>
          ))}
        </div>

        <div style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px' }}>
          Ai đang giữ giải
        </div>
        <div
          style={{
            backgroundColor: card,
            border: `1px solid ${border}`,
            borderRadius: '10px',
            overflow: 'hidden',
            marginBottom: '20px',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: pri, color: priText }}>
                <th style={{ padding: '8px 10px', textAlign: 'left', fontSize: '12px' }}>Giải</th>
                <th style={{ padding: '8px 10px', textAlign: 'right', fontSize: '12px' }}>Mức thưởng</th>
                <th style={{ padding: '8px 10px', textAlign: 'left', fontSize: '12px' }}>Siêu thị</th>
                <th style={{ padding: '8px 10px', textAlign: 'right', fontSize: '12px' }}>Chỉ số</th>
              </tr>
            </thead>
            <tbody>
              {prizeSlots.map((slot) => (
                <tr key={slot.label} style={{ borderTop: `1px solid ${border}` }}>
                  <td style={{ padding: '7px 10px', fontWeight: 600 }}>{slot.label}</td>
                  <td
                    style={{
                      padding: '7px 10px',
                      textAlign: 'right',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {formatVnd(slot.amount)}đ
                  </td>
                  <td style={{ padding: '7px 10px' }}>
                    {slot.winner ? slot.winner.ten : <span style={{ color: muted }}>Chưa có</span>}
                  </td>
                  <td
                    style={{
                      padding: '7px 10px',
                      textAlign: 'right',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {slot.winner
                      ? slot.type === 'sell'
                        ? `TB ${formatPct(slot.winner.avg)}`
                        : `Tăng trưởng ${formatSignedPct(slot.winner.g)}`
                      : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px' }}>
          Bảng xếp hạng chi tiết
        </div>
        <div
          style={{
            backgroundColor: card,
            border: `1px solid ${border}`,
            borderRadius: '10px',
            overflow: 'hidden',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: pri, color: priText }}>
                {[
                  'Siêu thị',
                  '%Cá',
                  '%Trứng',
                  'TB',
                  'ĐK1',
                  'DT T11 (đ)',
                  'DT T12 dự kiến (đ)',
                  'Tăng trưởng',
                  'ĐK2',
                  'Hạng TT',
                  'Hạng %BĐ',
                  'Thưởng (đ)',
                  'Đánh giá',
                ].map((h, i) => (
                  <th
                    key={h}
                    style={{
                      padding: '8px 6px',
                      fontSize: '11.5px',
                      textAlign: i === 0 || i === 12 ? 'left' : 'center',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((x) => {
                const rowBg = x.money > 0 ? goldBg : 'transparent';
                return (
                  <tr key={x.mst} style={{ borderTop: `1px solid ${border}`, backgroundColor: rowBg }}>
                    <td style={{ padding: '6px', fontWeight: x.money > 0 ? 700 : 500 }}>{x.ten}</td>
                    <td style={{ padding: '6px', textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                      {formatPct(x.c, 0)}
                    </td>
                    <td style={{ padding: '6px', textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                      {formatPct(x.t, 0)}
                    </td>
                    <td style={{ padding: '6px', textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      {formatPct(x.avg)}
                    </td>
                    <td
                      style={{
                        padding: '6px',
                        textAlign: 'center',
                        fontWeight: 600,
                        backgroundColor: x.k1 ? okBg : noBg,
                        color: x.k1 ? okTx : noTx,
                      }}
                    >
                      {x.k1 ? 'Đạt' : 'Chưa'}
                    </td>
                    <td style={{ padding: '6px', textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                      {formatVnd(x.t11)}
                    </td>
                    <td style={{ padding: '6px', textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                      {formatVnd(x.t12)}
                    </td>
                    <td style={{ padding: '6px', textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      {formatSignedPct(x.g)}
                    </td>
                    <td
                      style={{
                        padding: '6px',
                        textAlign: 'center',
                        fontWeight: 600,
                        backgroundColor: x.k2 ? okBg : noBg,
                        color: x.k2 ? okTx : noTx,
                      }}
                    >
                      {x.k2 ? 'Đạt' : 'Chưa'}
                    </td>
                    <td style={{ padding: '6px', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                      {x.hg ?? '–'}
                    </td>
                    <td style={{ padding: '6px', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                      {x.hb}
                    </td>
                    <td style={{ padding: '6px', textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                      {x.money > 0 ? formatVnd(x.money) : ''}
                    </td>
                    <td style={{ padding: '6px', fontSize: '12px' }}>{x.note}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: '10px', fontSize: '12px', color: muted }}>
          DT T12 là số dự kiến = DT T11 × (1 + %±DT so T11 trong báo cáo), tính riêng Cá và Trứng. Tăng trưởng xếp hạng theo %. %bán được là lũy kế từ đầu tháng.
        </div>
      </div>
    </div>
  );
}
