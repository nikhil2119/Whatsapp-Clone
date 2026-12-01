import { Users, X } from "lucide-react";

export type InAppNotification = {
  id: string;
  title: string;
  body: string;
  isGroup?: boolean;
  onClick?: () => void;
};

type NotificationToastProps = {
  notification: InAppNotification | null;
  onDismiss: () => void;
};

export function NotificationToast({
  notification,
  onDismiss,
}: NotificationToastProps) {
  if (!notification) return null;

  const handleCardClick = () => {
    notification.onClick?.();
    onDismiss();
  };

  return (
    <div className="fixed right-4 top-4 z-50 w-80 max-w-[calc(100vw-2rem)]">
      <div
        role="button"
        tabIndex={0}
        onClick={handleCardClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleCardClick();
          }
        }}
        className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e9edef] dark:border-[#303d45] bg-white dark:bg-[#202c33] p-3 shadow-xl transition hover:bg-[#f8f9fa] dark:hover:bg-[#2a3942]"
      >
        <div
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold ${
            notification.isGroup
              ? "bg-[#00a884]/15 text-[#00a884]"
              : "bg-[#d9fdd3] text-[#075e54]"
          }`}
        >
          {notification.isGroup ? (
            <Users size={18} />
          ) : (
            notification.title.charAt(0).toUpperCase() || "U"
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="m-0 truncate text-sm font-semibold text-[#111b21] dark:text-[#e9edef]">
            {notification.title}
          </p>
          <p className="m-0 mt-0.5 truncate text-xs text-[#667781] dark:text-[#aebac1]">
            {notification.body}
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
          }}
          aria-label="Dismiss notification"
          className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-[#54656f] dark:text-[#aebac1] hover:bg-[#f0f2f5] dark:hover:bg-[#374650]"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
