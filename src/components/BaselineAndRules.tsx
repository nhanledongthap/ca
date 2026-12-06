import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  formatVnd,
  GROWTH_PRIZES,
  SELL_THROUGH_PRIZES,
  STORES_T11,
} from '../lib/competition';

interface BaselineAndRulesProps {
  onSelectStoreMst?: (mst: number) => void;
}

export function BaselineAndRules({ onSelectStoreMst }: BaselineAndRulesProps) {
  const [query, setQuery] = useState('');

  const filteredStores = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return STORES_T11;
    return STORES_T11.filter(
      (s) => s.ten.toLowerCase().includes(q) || String(s.mst).includes(q)
    );
  }, [query]);

  const totalT11Ca = useMemo(
    () => STORES_T11.reduce((sum, s) => sum + s.dtCaT11, 0),
    []
  );
  const totalT11Trung = useMemo(
    () => STORES_T11.reduce((sum, s) => sum + s.dtTrungT11, 0),
    []
  );

  return (
    <section id="moc-t11" className="mt-10 scroll-mt-20 space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#DCE5DD] bg-white p-5 sm:p-6 lg:col-span-5 dark:border-[#243228] dark:bg-[#141E17]">
          <h2 className="text-base font-bold text-[#16221A] dark:text-[#ECF4EE]">
            Thể lệ &amp; Cơ cấu giải thưởng
          </h2>
          <p className="mt-1.5 text-sm text-[#4A5D50] dark:text-[#9BB0A1]">
            Áp dụng cho 21 siêu thị thuộc khu vực Văn Nhẩn-9363 trong tháng 12/2026.
          </p>

          <div className="mt-5 space-y-4 border-t border-[#E6EDE7] pt-4 text-sm dark:border-[#243228]">
            <div>
              <div className="font-semibold text-[#16221A] dark:text-[#ECF4EE]">
                Điều kiện xét thưởng
              </div>
              <ul className="mt-1.5 space-y-1 text-[#4A5D50] dark:text-[#A3B5A8]">
                <li>
                  • ĐK1 (% bán được): Trung bình (%BĐ Cá + %BĐ Trứng) / 2 phải lớn hơn{' '}
                  <span className="font-mono font-semibold text-[#16221A] dark:text-[#ECF4EE]">
                    96,0%
                  </span>
                  .
                </li>
                <li>
                  • ĐK2 (Doanh thu): Tổng DT T12 dự kiến (Cá + Trứng) phải vượt tổng DT T11.
                </li>
              </ul>
            </div>

            <div>
              <div className="font-semibold text-[#16221A] dark:text-[#ECF4EE]">
                Giải Tăng trưởng (xét trên ST đạt đủ ĐK1 &amp; ĐK2)
              </div>
              <div className="mt-2 divide-y divide-[#EEF3EE] rounded-lg border border-[#E6EDE7] dark:divide-[#243228] dark:border-[#243228]">
                {[1, 2, 3].map((rank) => (
                  <div
                    key={rank}
                    className="flex items-center justify-between px-3 py-2 text-sm"
                  >
                    <span className="text-[#2D3E33] dark:text-[#D5E2D9]">
                      {GROWTH_PRIZES[rank][0]}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[#166534] dark:text-[#4ADE80]">
                      {formatVnd(GROWTH_PRIZES[rank][1])}đ
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between px-3 py-2 text-sm">
                  <span className="text-[#2D3E33] dark:text-[#D5E2D9]">
                    3 Giải Khuyến khích (Top 4–6)
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[#166534] dark:text-[#4ADE80]">
                    500.000đ / giải
                  </span>
                </div>
              </div>
            </div>

            <div>
              <div className="font-semibold text-[#16221A] dark:text-[#ECF4EE]">
                Giải % Bán được cao nhất (phải đạt đủ ĐK1 &amp; ĐK2)
              </div>
              <p className="mt-1 text-xs text-[#566A5C] dark:text-[#9BB0A1]">
                Chỉ xét trao Top 2 giải cho các siêu thị đạt đủ cả 2 điều kiện; nếu không đạt chỉ xếp hạng.
              </p>
              <div className="mt-2 divide-y divide-[#EEF3EE] rounded-lg border border-[#E6EDE7] dark:divide-[#243228] dark:border-[#243228]">
                {[1, 2].map((rank) => (
                  <div
                    key={rank}
                    className="flex items-center justify-between px-3 py-2 text-sm"
                  >
                    <span className="text-[#2D3E33] dark:text-[#D5E2D9]">
                      {SELL_THROUGH_PRIZES[rank][0]} (Top {rank} %BĐ đạt 2 ĐK)
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                      {formatVnd(SELL_THROUGH_PRIZES[rank][1])}đ
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg bg-[#F6F8F6] p-3.5 text-xs leading-relaxed text-[#4A5D50] dark:bg-[#0F1712] dark:text-[#9BB0A1]">
              <span className="font-semibold text-[#16221A] dark:text-[#ECF4EE]">
                Định dạng file đầu vào:
              </span>{' '}
              File Excel báo cáo ngày tên dạng{' '}
              <span className="font-mono">LÃI GỘP - SẢN LƯỢNG NH FRESH YYYYMMDD.xlsx</span>, chứa
              sheet <span className="font-mono">ST</span>. Mọi tính toán được thực hiện trực tiếp
              trên trình duyệt của bạn.
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE5DD] bg-white p-5 sm:p-6 lg:col-span-7 dark:border-[#243228] dark:bg-[#141E17]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-[#16221A] dark:text-[#ECF4EE]">
                Mốc doanh thu Tháng 11 (21 Siêu thị)
              </h2>
              <p className="mt-0.5 text-xs text-[#566A5C] dark:text-[#9BB0A1]">
                Tổng khu vực: {formatVnd(totalT11Ca + totalT11Trung)}đ · Cá:{' '}
                {formatVnd(totalT11Ca)}đ · Trứng: {formatVnd(totalT11Trung)}đ
              </p>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7F71]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm tên ST hoặc MST..."
                aria-label="Tìm tên siêu thị hoặc mã siêu thị trong bảng mốc T11"
                className="w-full rounded-lg border border-[#DCE5DD] bg-[#F9FBF9] py-1.5 pl-9 pr-3 text-sm text-[#16221A] placeholder:text-[#7B8F81] focus:border-[#166534] focus:outline-none dark:border-[#2B3B30] dark:bg-[#0F1712] dark:text-[#ECF4EE] dark:focus:border-[#4ADE80]"
              />
            </div>
          </div>

          <div className="mt-4 max-h-[420px] overflow-auto rounded-lg border border-[#E6EDE7] dark:border-[#243228]">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="sticky top-0 bg-[#F2F6F3] text-xs font-semibold text-[#3C4E42] dark:bg-[#1B281F] dark:text-[#C4D6C9]">
                <tr>
                  <th className="px-3 py-2.5">MST</th>
                  <th className="px-3 py-2.5">Siêu thị</th>
                  <th className="px-3 py-2.5 text-right">DT Cá T11</th>
                  <th className="px-3 py-2.5 text-right">DT Trứng T11</th>
                  <th className="px-3 py-2.5 text-right">Tổng mốc T11</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EE] dark:divide-[#243228]">
                {filteredStores.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-8 text-center text-sm text-[#566A5C] dark:text-[#9BB0A1]"
                    >
                      Không tìm thấy siêu thị nào khớp với “{query}”.
                    </td>
                  </tr>
                ) : (
                  filteredStores.map((s) => (
                    <tr
                      key={s.mst}
                      className="hover:bg-[#F7FAF7] dark:hover:bg-[#19261D]"
                    >
                      <td className="px-3 py-2 font-mono text-xs tabular-nums text-[#566A5C] dark:text-[#9BB0A1]">
                        {s.mst}
                      </td>
                      <td className="px-3 py-2 font-medium text-[#16221A] dark:text-[#ECF4EE]">
                        {onSelectStoreMst ? (
                          <button
                            type="button"
                            onClick={() => onSelectStoreMst(s.mst)}
                            className="text-left font-medium text-[#166534] underline-offset-2 hover:underline cursor-pointer dark:text-[#4ADE80]"
                          >
                            {s.ten}
                          </button>
                        ) : (
                          s.ten
                        )}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-xs tabular-nums text-[#3C4E42] dark:text-[#C4D6C9]">
                        {formatVnd(s.dtCaT11)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-xs tabular-nums text-[#3C4E42] dark:text-[#C4D6C9]">
                        {formatVnd(s.dtTrungT11)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-xs font-semibold tabular-nums text-[#16221A] dark:text-[#ECF4EE]">
                        {formatVnd(s.dtCaT11 + s.dtTrungT11)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
