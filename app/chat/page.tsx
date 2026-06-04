import { Suspense } from "react";
import ChatInterface from "@/components/chat/ChatInterface";

export default function ChatPage() {
  return (
    <div className="flex h-[calc(100dvh-112px)] flex-col md:h-[calc(100dvh-72px)]">
      <div className="mb-3 shrink-0">
        <h1 className="text-lg font-bold text-calm-800">AI 회복 코치</h1>
        <p className="text-sm text-calm-500">
          지금 상태를 이야기해 주세요. 상황에 맞는 회복 방법을 함께 찾아드릴게요.
        </p>
      </div>
      <div className="min-h-0 flex-1">
        <Suspense>
          <ChatInterface />
        </Suspense>
      </div>
    </div>
  );
}
