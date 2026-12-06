import * as XLSX from 'xlsx';

export interface StoreBaseline {
  mst: number;
  ten: string;
  dtCaT11: number;
  dtTrungT11: number;
}

export interface RawStoreRow {
  mst: number;
  ten: string;
  c: number; // % bán được Cá
  t: number; // % bán được Trứng
  gc: number; // % tăng giảm DT Cá so T11
  gt: number; // % tăng giảm DT Trứng so T11
}

export interface ParsedReport {
  date: string;
  fileName?: string;
  rows: RawStoreRow[];
  miss: number;
  isSample?: boolean;
  isShared?: boolean;
  updatedByName?: string;
  updatedAt?: string;
}

export function formatDateTimeVi(iso?: string): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yyyy = dt.getFullYear();
  const hh = String(dt.getHours()).padStart(2, '0');
  const min = String(dt.getMinutes()).padStart(2, '0');
  return `${hh}:${min} ${dd}/${mm}/${yyyy}`;
}

export interface CalculatedStoreRow extends RawStoreRow {
  avg: number;
  caT11: number;
  trungT11: number;
  caT12: number;
  trungT12: number;
  t11: number;
  t12: number;
  g: number;
  k1: boolean;
  k2: boolean;
  ok: boolean;
  hg?: number;
  hb: number;
  hbEligible?: number;
  prize: string[];
  money: number;
  note: string;
}

export interface PrizeSlot {
  label: string;
  amount: number;
  type: 'growth' | 'sell';
  winner: CalculatedStoreRow | undefined;
}

export interface LeaderboardSummary {
  list: CalculatedStoreRow[];
  prizeSlots: PrizeSlot[];
  totalMoney: number;
  avgSellThrough: number;
  passK1Count: number;
  passK2Count: number;
  passBothCount: number;
  top6GrowthThreshold: number | null;
  top1GrowthThreshold: number | null;
  silverSellThreshold: number | null;
  goldSellThreshold: number | null;
  eligibleGrowthCount: number;
}

export const STORES_T11: StoreBaseline[] = [
  { mst: 30455, ten: 'Văn Giáo', dtCaT11: 23619162, dtTrungT11: 46478361 },
  { mst: 35562, ten: 'Chợ Tà Đảnh', dtCaT11: 51983834, dtTrungT11: 21025442 },
  { mst: 35547, ten: 'Chợ Cô Tô', dtCaT11: 27641381, dtTrungT11: 13932556 },
  { mst: 29756, ten: 'Chợ Kênh 7', dtCaT11: 51521062, dtTrungT11: 11987913 },
  { mst: 9376, ten: 'Lương An Trà (Giồng Cát)', dtCaT11: 37570866, dtTrungT11: 17182129 },
  { mst: 5118, ten: 'Thửa 17 Vĩnh Bình', dtCaT11: 51248512, dtTrungT11: 20363908 },
  { mst: 6119, ten: 'Thửa 368 Tri Tôn', dtCaT11: 139918033, dtTrungT11: 51451124 },
  { mst: 6220, ten: 'Thửa 206 Nhà Bàng', dtCaT11: 185195273, dtTrungT11: 43303329 },
  { mst: 27944, ten: 'Vĩnh Gia', dtCaT11: 68468667, dtTrungT11: 12348834 },
  { mst: 8873, ten: 'An Hảo', dtCaT11: 44624293, dtTrungT11: 25679839 },
  { mst: 15033, ten: 'Bình Đức', dtCaT11: 32125808, dtTrungT11: 12514553 },
  { mst: 7140, ten: 'Ngô Tự Lợi (Ba Chúc)', dtCaT11: 75094559, dtTrungT11: 29221378 },
  { mst: 30256, ten: 'Cần Đăng', dtCaT11: 92771483, dtTrungT11: 34886197 },
  { mst: 5806, ten: 'Lô 17 Chi Lăng', dtCaT11: 115732088, dtTrungT11: 41536364 },
  { mst: 9307, ten: 'Mỹ Hòa Hưng', dtCaT11: 44571365, dtTrungT11: 16304379 },
  { mst: 10070, ten: 'Thạnh Mỹ Tây', dtCaT11: 72873886, dtTrungT11: 19658434 },
  { mst: 4687, ten: 'Thửa 1615 Mỹ Quý', dtCaT11: 87361621, dtTrungT11: 32969527 },
  { mst: 8653, ten: 'Trần Hưng Đạo', dtCaT11: 87093239, dtTrungT11: 53529091 },
  { mst: 5019, ten: 'Thửa 74 Tịnh Biên', dtCaT11: 86731774, dtTrungT11: 32035192 },
  { mst: 4684, ten: 'Thửa 145 Vĩnh Thuận (Chợ Vịnh Tre)', dtCaT11: 36194122, dtTrungT11: 19350351 },
  { mst: 50118, ten: 'Chợ Tân Tuyến', dtCaT11: 8161994, dtTrungT11: 1104762 },
];

export const SELL_THROUGH_THRESHOLD = 0.96;
export const DAYS_IN_DEC = 31;

export const GROWTH_PRIZES: Record<number, [string, number]> = {
  1: ['Giải Nhất', 2_000_000],
  2: ['Giải Nhì', 1_500_000],
  3: ['Giải Ba', 1_000_000],
  4: ['Giải Khuyến khích', 500_000],
  5: ['Giải Khuyến khích', 500_000],
  6: ['Giải Khuyến khích', 500_000],
};

export const SELL_THROUGH_PRIZES: Record<number, [string, number]> = {
  1: ['Giải Vàng', 1_000_000],
  2: ['Giải Bạc', 500_000],
};

export function formatPct(v: number, decimals = 1): string {
  return (v * 100).toFixed(decimals).replace('.', ',') + '%';
}

export function formatSignedPct(v: number, decimals = 1): string {
  const prefix = v > 0 ? '+' : '';
  return prefix + (v * 100).toFixed(decimals).replace('.', ',') + '%';
}

export function formatVnd(v: number): string {
  return Math.round(v).toLocaleString('vi-VN');
}

export function parseReportDays(dateStr: string): {
  daysElapsed: number;
  remainingDays: number;
  totalDays: number;
  isEstimatedDate: boolean;
} {
  const m = dateStr.match(/^(\d{1,2})\/(\d{1,2})$/);
  if (m) {
    const day = Math.min(DAYS_IN_DEC, Math.max(1, Number(m[1])));
    return {
      daysElapsed: day,
      remainingDays: Math.max(0, DAYS_IN_DEC - day),
      totalDays: DAYS_IN_DEC,
      isEstimatedDate: false,
    };
  }
  const fallbackDay = Math.min(DAYS_IN_DEC, Math.max(1, new Date().getDate()));
  return {
    daysElapsed: fallbackDay,
    remainingDays: Math.max(0, DAYS_IN_DEC - fallbackDay),
    totalDays: DAYS_IN_DEC,
    isEstimatedDate: true,
  };
}

export async function parseReportFile(file: File): Promise<ParsedReport> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const ws = wb.Sheets['ST'];

  if (!ws) {
    throw new Error('Không thấy sheet “ST” trong file.');
  }

  const sheetRows = XLSX.utils.sheet_to_json<(string | number | null)[]>(ws, {
    header: 1,
    defval: null,
  });

  const rowMap = new Map<number, (string | number | null)[]>();
  for (const r of sheetRows) {
    if (r && r[2] != null) {
      const code = Number(String(r[2]).trim());
      if (!Number.isNaN(code) && code > 0) {
        rowMap.set(code, r);
      }
    }
  }

  const dateMatch = file.name.match(/(\d{4})(\d{2})(\d{2})/);
  const dt = dateMatch
    ? new Date(Number(dateMatch[1]), Number(dateMatch[2]) - 1, Number(dateMatch[3]) - 1)
    : null;
  const formattedDate = dt
    ? `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`
    : file.name.replace(/\.xlsx$/i, '');

  const rows: RawStoreRow[] = [];
  for (const b of STORES_T11) {
    const r = rowMap.get(b.mst);
    if (r) {
      rows.push({
        mst: b.mst,
        ten: b.ten,
        c: Number(r[17]) || 0,
        t: Number(r[35]) || 0,
        gc: Number(r[14]) || 0,
        gt: Number(r[32]) || 0,
      });
    }
  }

  if (rows.length === 0) {
    throw new Error('Không tìm thấy siêu thị nào thuộc khu vực Văn Nhẩn-9363 trong sheet “ST”.');
  }

  return {
    date: formattedDate,
    fileName: file.name,
    rows,
    miss: STORES_T11.length - rows.length,
    isSample: false,
    updatedAt: new Date().toISOString(),
  };
}

export function calculateLeaderboard(rows: RawStoreRow[]): LeaderboardSummary {
  const list: CalculatedStoreRow[] = rows.map((x) => {
    const b = STORES_T11.find((q) => q.mst === x.mst);
    const caT11 = b ? b.dtCaT11 : 0;
    const trungT11 = b ? b.dtTrungT11 : 0;
    const caT12 = caT11 * (1 + x.gc);
    const trungT12 = trungT11 * (1 + x.gt);
    const t11 = caT11 + trungT11;
    const t12 = caT12 + trungT12;
    const avg = (x.c + x.t) / 2;
    const g = t11 > 0 ? t12 / t11 - 1 : 0;
    const k1 = avg > SELL_THROUGH_THRESHOLD;
    const k2 = t12 > t11;

    return {
      ...x,
      avg,
      caT11,
      trungT11,
      caT12,
      trungT12,
      t11,
      t12,
      g,
      k1,
      k2,
      ok: k1 && k2,
      hb: 0,
      prize: [],
      money: 0,
      note: '',
    };
  });

  // Giải Tăng trưởng: chỉ xét các ST đạt đủ 2 điều kiện (ĐK1 & ĐK2)
  const eligibleGrowth = list.filter((x) => x.ok).sort((a, b) => b.g - a.g);
  eligibleGrowth.forEach((x, idx) => {
    const rank = idx + 1;
    x.hg = rank;
    const pz = GROWTH_PRIZES[rank];
    if (pz) {
      x.prize.push(pz[0]);
      x.money += pz[1];
    }
  });

  // Xếp hạng % bán được chung cho tất cả 21 siêu thị
  const byAvgAll = [...list].sort((a, b) => b.avg - a.avg);
  byAvgAll.forEach((x, idx) => {
    x.hb = idx + 1;
  });

  // Giải Vàng / Giải Bạc (% Bán được cao nhất): cũng phải đạt đủ 2 điều kiện mới lấy Top 2
  const eligibleByAvg = list.filter((x) => x.ok).sort((a, b) => b.avg - a.avg);
  eligibleByAvg.forEach((x, idx) => {
    const rank = idx + 1;
    x.hbEligible = rank;
    const vb = SELL_THROUGH_PRIZES[rank];
    if (vb) {
      x.prize.push(vb[0]);
      x.money += vb[1];
    }
  });

  const silverAvg = eligibleByAvg.length >= 2 ? eligibleByAvg[1].avg : null;
  const goldAvg = eligibleByAvg.length >= 1 ? eligibleByAvg[0].avg : null;
  const rank6Growth = eligibleGrowth.length >= 6 ? eligibleGrowth[5].g : null;
  const rank1Growth = eligibleGrowth.length >= 1 ? eligibleGrowth[0].g : null;

  for (const x of list) {
    const parts: string[] = [];
    if (x.prize.length > 0) {
      parts.push(`ĐANG GIỮ: ${x.prize.join(' + ')}.`);
    }
    if (!x.k1) {
      const diffPct = ((SELL_THROUGH_THRESHOLD - x.avg) * 100).toFixed(1).replace('.', ',');
      parts.push(`Thiếu ${diffPct} điểm % bán được (ĐK1).`);
    }
    if (!x.k2) {
      const diffTrieu = ((x.t11 - x.t12) / 1e6).toFixed(1).replace('.', ',');
      parts.push(`Thiếu ${diffTrieu} triệu DT để vượt T11 (ĐK2).`);
    }
    if (!x.ok && x.hb <= 2) {
      parts.push(`Hạng ${x.hb} %BĐ toàn khu vực nhưng chưa đủ 2 ĐK nên chỉ xếp hạng, chưa nhận Giải Vàng/Bạc.`);
    }
    if (x.ok && x.hg && !GROWTH_PRIZES[x.hg]) {
      parts.push(
        `Đủ ĐK, hạng ${x.hg} tăng trưởng, chưa vào Top 6.${
          rank6Growth !== null ? ` Cần ≥ ${formatPct(rank6Growth)} để vào Top 6.` : ''
        }`
      );
    }
    if (x.ok && (!x.hbEligible || x.hbEligible > 2) && silverAvg !== null && silverAvg > x.avg) {
      const diffSilver = ((silverAvg - x.avg) * 100).toFixed(1).replace('.', ',');
      parts.push(`Cách Giải Bạc ${diffSilver} điểm %.`);
    }
    x.note = parts.join(' ');
  }

  const sortedDefault = [...list].sort(
    (a, b) => b.money - a.money || Number(b.ok) - Number(a.ok) || b.g - a.g
  );

  const prizeSlots: PrizeSlot[] = [
    ...Object.entries(GROWTH_PRIZES).map(([rankStr, [name, amount]]) => {
      const rank = Number(rankStr);
      return {
        label: rank <= 3 ? name : `${name} (Top ${rank})`,
        amount,
        type: 'growth' as const,
        winner: sortedDefault.find((x) => x.hg === rank),
      };
    }),
    {
      label: 'Giải Vàng',
      amount: 1_000_000,
      type: 'sell',
      winner: eligibleByAvg[0],
    },
    {
      label: 'Giải Bạc',
      amount: 500_000,
      type: 'sell',
      winner: eligibleByAvg[1],
    },
  ];

  const totalMoney = sortedDefault.reduce((s, x) => s + x.money, 0);
  const avgSellThrough =
    sortedDefault.length > 0
      ? sortedDefault.reduce((s, x) => s + x.avg, 0) / sortedDefault.length
      : 0;

  return {
    list: sortedDefault,
    prizeSlots,
    totalMoney,
    avgSellThrough,
    passK1Count: sortedDefault.filter((x) => x.k1).length,
    passK2Count: sortedDefault.filter((x) => x.k2).length,
    passBothCount: sortedDefault.filter((x) => x.ok).length,
    top6GrowthThreshold: rank6Growth,
    top1GrowthThreshold: rank1Growth,
    silverSellThreshold: silverAvg,
    goldSellThreshold: goldAvg,
    eligibleGrowthCount: eligibleGrowth.length,
  };
}

export function buildZaloSummary(report: ParsedReport): string {
  const { prizeSlots, totalMoney, passBothCount, list, avgSellThrough } = calculateLeaderboard(
    report.rows
  );
  const updatedStr = formatDateTimeVi(report.updatedAt);
  const lines = [
    `THI ĐUA THỦY HẢI SẢN & TRỨNG T12/2026 – VĂN NHẨN-9363`,
    `Số liệu đến ngày: ${report.date}${report.isSample ? ' (Dữ liệu minh họa)' : ''}${updatedStr ? ` · Cập nhật: ${updatedStr}` : ''}`,
    `Đạt đủ 2 ĐK: ${passBothCount}/${list.length} ST · TB %BĐ khu vực: ${formatPct(avgSellThrough)} · Tổng thưởng đang giữ: ${formatVnd(totalMoney)}đ`,
    ``,
    `DANH SÁCH GIỮ GIẢI:`,
    ...prizeSlots.map((slot) => {
      if (!slot.winner) return `- ${slot.label}: Chưa có`;
      const metric =
        slot.type === 'sell'
          ? `TB ${formatPct(slot.winner.avg)}`
          : `TT ${formatSignedPct(slot.winner.g)}`;
      return `- ${slot.label} (${formatVnd(slot.amount)}đ): ${slot.winner.ten} (${metric})`;
    }),
  ];
  return lines.join('\n');
}

export const SAMPLE_REPORT: ParsedReport = {
  date: '05/12',
  fileName: 'LÃI GỘP - SẢN LƯỢNG NH FRESH 20261206 (Dữ liệu mẫu).xlsx',
  miss: 0,
  isSample: true,
  rows: [
    { mst: 6119, ten: 'Thửa 368 Tri Tôn', c: 0.982, t: 0.974, gc: 0.145, gt: 0.118 },
    { mst: 6220, ten: 'Thửa 206 Nhà Bàng', c: 0.968, t: 0.965, gc: 0.121, gt: 0.095 },
    { mst: 8653, ten: 'Trần Hưng Đạo', c: 0.975, t: 0.969, gc: 0.082, gt: 0.142 },
    { mst: 5806, ten: 'Lô 17 Chi Lăng', c: 0.962, t: 0.968, gc: 0.074, gt: 0.105 },
    { mst: 4687, ten: 'Thửa 1615 Mỹ Quý', c: 0.979, t: 0.972, gc: 0.068, gt: 0.052 },
    { mst: 5019, ten: 'Thửa 74 Tịnh Biên', c: 0.958, t: 0.969, gc: 0.055, gt: 0.064 },
    { mst: 7140, ten: 'Ngô Tự Lợi (Ba Chúc)', c: 0.965, t: 0.961, gc: 0.042, gt: 0.038 },
    { mst: 30256, ten: 'Cần Đăng', c: 0.986, t: 0.981, gc: -0.025, gt: 0.012 },
    { mst: 30455, ten: 'Văn Giáo', c: 0.971, t: 0.962, gc: 0.021, gt: 0.049 },
    { mst: 35562, ten: 'Chợ Tà Đảnh', c: 0.952, t: 0.959, gc: 0.088, gt: 0.045 },
    { mst: 35547, ten: 'Chợ Cô Tô', c: 0.946, t: 0.955, gc: -0.041, gt: 0.015 },
    { mst: 29756, ten: 'Chợ Kênh 7', c: 0.967, t: 0.958, gc: 0.031, gt: -0.012 },
    { mst: 9376, ten: 'Lương An Trà (Giồng Cát)', c: 0.959, t: 0.964, gc: -0.015, gt: 0.062 },
    { mst: 5118, ten: 'Thửa 17 Vĩnh Bình', c: 0.963, t: 0.959, gc: 0.024, gt: -0.031 },
    { mst: 27944, ten: 'Vĩnh Gia', c: 0.941, t: 0.948, gc: -0.065, gt: -0.022 },
    { mst: 8873, ten: 'An Hảo', c: 0.957, t: 0.968, gc: 0.019, gt: 0.025 },
    { mst: 15033, ten: 'Bình Đức', c: 0.972, t: 0.963, gc: -0.038, gt: -0.011 },
    { mst: 9307, ten: 'Mỹ Hòa Hưng', c: 0.961, t: 0.954, gc: 0.044, gt: 0.033 },
    { mst: 10070, ten: 'Thạnh Mỹ Tây', c: 0.968, t: 0.957, gc: 0.035, gt: 0.019 },
    { mst: 4684, ten: 'Thửa 145 Vĩnh Thuận (Chợ Vịnh Tre)', c: 0.951, t: 0.962, gc: -0.022, gt: 0.031 },
    { mst: 50118, ten: 'Chợ Tân Tuyến', c: 0.935, t: 0.944, gc: -0.082, gt: -0.045 },
  ],
};
