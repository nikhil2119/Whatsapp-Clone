import { CheckCheck, X } from "lucide-react";
import type { GroupChat, GroupMessage } from "../../services/groupChatService";
import { formatChatTime } from "../../utils/dateUtils";

type ImageLightboxModalProps = {
  imageUrl: string | null;
  onClose: () => void;
};

export function ImageLightboxModal({
  imageUrl,
  onClose,
}: ImageLightboxModalProps) {
  if (!imageUrl) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close image preview"
        className="absolute right-4 top-4 grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
      >
        <X size={22} />
      </button>
      <img
        src={imageUrl}
        alt="Full preview"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] max-w-[90vw] rounded-lg object-contain"
      />
    </div>
  );
}

type MessageInfoModalProps = {
  messageInfo: GroupMessage | null;
  currentGroup: GroupChat | null;
  currentUserId: string;
  getSenderName: (senderId: string) => string;
  onClose: () => void;
};

export function MessageInfoModal({
  messageInfo,
  currentGroup,
  currentUserId,
  getSenderName,
  onClose,
}: MessageInfoModalProps) {
  if (!messageInfo || !currentGroup) return null;

  const otherIds = Object.keys(currentGroup.participants ?? {}).filter(
    (uid) => uid !== currentUserId
  );
  const lastReadMap = currentGroup.lastRead ?? {};
  const readBy = otherIds.filter(
    (uid) => (lastReadMap[uid] ?? 0) >= messageInfo.createdAt
  );
  const pendingBy = otherIds.filter(
    (uid) => (lastReadMap[uid] ?? 0) < messageInfo.createdAt
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-xl bg-white dark:bg-[#202c33] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-[#e9edef] dark:border-[#303d45] px-5 py-3.5">
          <h3 className="m-0 text-base font-semibold text-[#111b21] dark:text-[#e9edef]">
            Message Info
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] hover:bg-[#f0f2f5] dark:hover:bg-[#374650]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[65dvh] overflow-y-auto p-5 space-y-4">
          <div className="rounded-lg bg-[#d9fdd3] dark:bg-[#005c4b] px-3 py-2 text-xs text-[#111b21] dark:text-[#e9edef]">
            {messageInfo.text || messageInfo.fileName || "Media attachment"}
          </div>

          {/* Read by */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#53bdeb]">
              <CheckCheck size={15} />
              <span>Read by ({readBy.length})</span>
            </div>
            {readBy.length > 0 ? (
              <ul className="m-0 list-none space-y-2 p-0">
                {readBy.map((uid) => (
                  <li
                    key={uid}
                    className="flex items-center justify-between text-sm text-[#111b21] dark:text-[#e9edef]"
                  >
                    <span>{getSenderName(uid)}</span>
                    <span className="text-[11px] text-[#667781] dark:text-[#aebac1]">
                      {formatChatTime(lastReadMap[uid])}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-xs text-[#8696a0]">No one yet</p>
            )}
          </div>

          {/* Delivered to / Pending */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#8696a0]">
              <CheckCheck size={15} />
              <span>Delivered to ({pendingBy.length})</span>
            </div>
            {pendingBy.length > 0 ? (
              <ul className="m-0 list-none space-y-2 p-0">
                {pendingBy.map((uid) => (
                  <li
                    key={uid}
                    className="text-sm text-[#667781] dark:text-[#aebac1]"
                  >
                    {getSenderName(uid)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-xs text-[#8696a0]">Read by everyone</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
