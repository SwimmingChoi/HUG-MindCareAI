"use client";

import type { ReferralResource } from "@/lib/resources/types";

type CrisisModalProps = {
  open: boolean;
  onClose: () => void;
  hotlines: ReferralResource[];
};

/**
 * 위기 안내 모달 (정적, Phase 1).
 * 기관 정보는 props로 받은 resources.json 값만 표시한다 (하드코딩 금지).
 * AI가 단독 대응을 암시하지 않고, 사람/응급기관 연결을 우선한다는 메시지를 명확히 한다.
 */
export default function CrisisModal({ open, onClose, hotlines }: CrisisModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="위기 도움 안내"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between">
          <h2 className="text-lg font-bold text-crisis-700">지금 도움이 필요하신가요?</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-md p-1 text-calm-400 hover:bg-calm-50"
          >
            ✕
          </button>
        </div>

        <p className="mb-4 text-sm leading-relaxed text-calm-700">
          지금은 AI와 계속 대화하기보다 <strong>즉시 사람의 도움</strong>을 받는 것이 안전합니다.
          혼자 있으면 위험할 것 같다면 가까운 동료·가족·친구에게 바로 연락해 함께 있어 달라고 요청해 주세요.
        </p>

        <ul className="space-y-2">
          {hotlines.map((r) => (
            <li key={r.id}>
              <a
                href={r.phone ? `tel:${r.phone}` : r.url}
                className="flex items-center justify-between rounded-xl border border-crisis-100 bg-crisis-50 px-4 py-3 transition hover:bg-crisis-100"
              >
                <span className="flex flex-col">
                  <span className="font-semibold text-crisis-700">{r.name}</span>
                  <span className="text-xs text-calm-600">{r.description}</span>
                </span>
                {r.phone && (
                  <span className="ml-3 shrink-0 rounded-lg bg-crisis-600 px-3 py-1.5 text-sm font-bold text-white">
                    {r.phone}
                  </span>
                )}
              </a>
            </li>
          ))}
        </ul>

        <p className="mt-4 text-xs leading-relaxed text-calm-500">
          이 서비스는 의료 서비스가 아니며 진단·치료를 제공하지 않습니다. 한국 외 지역에서는 해당 국가의 응급번호를 이용해 주세요.
        </p>
      </div>
    </div>
  );
}
