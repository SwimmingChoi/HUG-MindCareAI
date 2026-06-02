"use client";

import { useState } from "react";
import type { ReferralResource } from "@/lib/resources/types";
import CrisisModal from "./CrisisModal";

type EmergencyButtonProps = {
  /** 서버에서 resources.json으로부터 읽어 전달한 위기 핫라인 목록 */
  hotlines: ReferralResource[];
  /** 헤더용 컴팩트 버튼 여부 */
  compact?: boolean;
};

/**
 * 상시 노출되는 위기 도움 버튼 (PLAN §7.2 긴급 도움 버튼).
 * 클릭 시 CrisisModal로 핵심 핫라인(109/1577-0199/112/119)을 즉시 안내한다.
 */
export default function EmergencyButton({ hotlines, compact = false }: EmergencyButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          compact
            ? "rounded-lg bg-crisis-600 px-3 py-1.5 text-sm font-bold text-white shadow-sm transition hover:bg-crisis-700"
            : "w-full rounded-xl bg-crisis-600 px-4 py-3 text-center font-bold text-white shadow-sm transition hover:bg-crisis-700"
        }
        aria-haspopup="dialog"
      >
        🆘 긴급 도움
      </button>
      <CrisisModal open={open} onClose={() => setOpen(false)} hotlines={hotlines} />
    </>
  );
}
