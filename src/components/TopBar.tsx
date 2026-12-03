import { Upload } from 'lucide-react';

interface TopBarProps {
  onPickFile: () => void;
}

export function TopBar({ onPickFile }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#DCE5DD] bg-[#FFFFFF]/95 backdrop-blur-sm dark:border-[#243228] dark:bg-[#121B15]/95">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <a
          href="#tong-quan"
          className="text-base font-bold tracking-tight text-[#166534] whitespace-nowrap shrink-0 sm:text-lg dark:text-[#4ADE80]"
        >
          Thi đua T12 · Văn Nhẩn-9363
        </a>

        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4A5D50] dark:text-[#A3B5A8]"
        >
          <a
            href="#tong-quan"
            className="hover:text-[#16221A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 dark:hover:text-[#F0F7F2]"
          >
            Tổng quan
          </a>
          <a
            href="#co-cau-giai"
            className="hover:text-[#16221A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 dark:hover:text-[#F0F7F2]"
          >
            Ai đang giữ giải
          </a>
          <a
            href="#bang-xep-hang"
            className="hover:text-[#16221A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 dark:hover:text-[#F0F7F2]"
          >
            Bảng xếp hạng
          </a>
          <a
            href="#moc-t11"
            className="hover:text-[#16221A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 dark:hover:text-[#F0F7F2]"
          >
            Mốc T11 &amp; Thể lệ
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPickFile}
            className="inline-flex items-center gap-2 rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#14532D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534] whitespace-nowrap shrink-0 cursor-pointer dark:bg-[#22C55E] dark:text-[#09140C] dark:hover:bg-[#4ADE80]"
          >
            <Upload className="h-4 w-4 shrink-0" />
            <span>Tải file Excel</span>
          </button>
        </div>
      </div>
    </header>
  );
}
