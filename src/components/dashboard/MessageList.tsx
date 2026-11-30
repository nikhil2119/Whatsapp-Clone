import { CheckCheck } from "lucide-react";
import type { ChatMessage } from "../../services/chatService";
import type { GroupChat, GroupMessage } from "../../services/groupChatService";
import { EncryptedMedia } from "../EncryptedMedia";

type MessageListProps =
  | {
      mode: "group";
      messages: GroupMessage[];
      currentUserId: string;
      currentGroup: GroupChat;
      groupName: string;
      getSenderName: (senderId: string) => string;
      onImageClick: (url: string) => void;
      onSelectMessageInfo: (msg: GroupMessage) => void;
    }
  | {
      mode: "private";
      messages: ChatMessage[];
      currentUserId: string;
      activeChatId: string | null;
      peerName: string;
      otherUserLastReadAt: number;
      onImageClick: (url: string) => void;
    };

export function MessageList(props: MessageListProps) {
  return (
    <section className="z-0 flex flex-1 flex-col gap-[9px] overflow-y-auto px-[clamp(18px,5vw,72px)] py-6 [scrollbar-color:#c7cdd0_transparent] [scrollbar-width:thin] max-[900px]:px-5 max-[640px]:px-2 max-[640px]:py-3">
      {props.mode === "group" ? (
        props.messages.length > 0 ? (
          props.messages.map((item) => {
            const isSent = item.senderId === props.currentUserId;

            if (item.isSystem) {
              return (
                <div key={item.id} className="flex w-full justify-center">
                  <div className="rounded-lg bg-[#fff5c4] dark:bg-[#3b3520] px-3 py-1.5 text-center text-[11px] text-[#54656f] dark:text-[#e9edef] shadow-none">
                    {props.getSenderName(item.senderId)} {item.text}
                  </div>
                </div>
              );
            }

            const otherIds = Object.keys(
              props.currentGroup.participants ?? {}
            ).filter((uid) => uid !== props.currentUserId);
            const lastReadMap = props.currentGroup.lastRead ?? {};
            const isReadByAll =
              otherIds.length > 0 &&
              otherIds.every((uid) => (lastReadMap[uid] ?? 0) >= item.createdAt);

            return (
              <div
                key={item.id}
                className={`flex w-full ${isSent ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`min-w-[90px] max-w-[min(72%,620px)] rounded-lg px-[11px] pt-2 pb-[5px] shadow-[0_1px_1px_rgba(11,20,26,0.13)] max-[640px]:max-w-[90%] ${
                    isSent
                      ? "rounded-tr-[2px] bg-[#d9fdd3] dark:bg-[#005c4b]"
                      : "rounded-tl-[2px] bg-white dark:bg-[#202c33]"
                  }`}
                >
                  {!isSent && (
                    <p className="m-0 mb-0.5 text-xs font-semibold text-[#00a884]">
                      {props.getSenderName(item.senderId)}
                    </p>
                  )}

                  {item.mediaUrl && (
                    <EncryptedMedia item={item} onImageClick={props.onImageClick} />
                  )}

                  {item.text && (
                    <p className="m-0 whitespace-pre-wrap wrap-break-word text-sm leading-[1.45] text-[#111b21] dark:text-[#e9edef] [overflow-wrap:anywhere]">
                      {item.text}
                    </p>
                  )}

                  <div className="mt-[3px] flex items-center justify-end gap-[3px] text-[10px] leading-none text-[#667781] dark:text-[#aebac1]">
                    <span>
                      {new Date(item.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>

                    {isSent && (
                      <button
                        type="button"
                        onClick={() => props.onSelectMessageInfo(item)}
                        title="Message info (Read by)"
                        aria-label="Message info"
                        className="inline-flex cursor-pointer items-center border-0 bg-transparent p-0"
                      >
                        <CheckCheck
                          size={15}
                          className={
                            isReadByAll ? "text-[#53bdeb]" : "text-[#8696a0]"
                          }
                        />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="m-auto flex items-center gap-[7px] self-center rounded-lg bg-[#fff5c4] dark:bg-[#3b3520] px-[13px] py-[9px] text-center text-[13px] text-[#54656f] dark:text-[#e9edef] shadow-none max-[640px]:mx-1">
            <span className="shrink-0 text-[#8696a0]">👥</span>
            <span className="break-words">
              Welcome to {props.groupName}! Start the conversation.
            </span>
          </div>
        )
      ) : props.activeChatId === null ? (
        <div className="m-auto self-center rounded-lg bg-white/90 dark:bg-[#202c33] px-[13px] py-[9px] text-center text-[13px] text-[#54656f] dark:text-[#e9edef] shadow-[0_1px_1px_rgba(11,20,26,0.1)]">
          Opening conversation...
        </div>
      ) : props.messages.length > 0 ? (
        props.messages.map((item) => {
          const isSent = item.senderId === props.currentUserId;
          const isRead = isSent && item.createdAt <= props.otherUserLastReadAt;

          return (
            <div
              key={item.id}
              className={`flex w-full ${isSent ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`min-w-[90px] max-w-[min(72%,620px)] rounded-lg px-[11px] pt-2 pb-[5px] shadow-[0_1px_1px_rgba(11,20,26,0.13)] max-[640px]:max-w-[90%] ${
                  isSent
                    ? "rounded-tr-[2px] bg-[#d9fdd3] dark:bg-[#005c4b]"
                    : "rounded-tl-[2px] bg-white dark:bg-[#202c33]"
                }`}
              >
                {item.mediaUrl && (
                  <EncryptedMedia item={item} onImageClick={props.onImageClick} />
                )}

                {item.text && (
                  <p className="m-0 whitespace-pre-wrap wrap-break-word text-sm leading-[1.45] text-[#111b21] dark:text-[#e9edef] [overflow-wrap:anywhere]">
                    {item.text}
                  </p>
                )}

                <div className="mt-[3px] flex items-center justify-end gap-[3px] text-[10px] leading-none text-[#667781] dark:text-[#aebac1]">
                  <span>
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>

                  {isSent && (
                    <CheckCheck
                      size={15}
                      className={isRead ? "text-[#53bdeb]" : "text-[#8696a0]"}
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })
      ) : (
        <div className="m-auto flex items-center gap-[7px] self-center rounded-lg bg-[#fff5c4] dark:bg-[#3b3520] px-[13px] py-[9px] text-center text-[13px] text-[#54656f] dark:text-[#e9edef] shadow-none max-[640px]:mx-1">
          <span className="shrink-0 text-[#8696a0]">🔒</span>
          <span className="break-words">
            Start a conversation with {props.peerName}
          </span>
        </div>
      )}
    </section>
  );
}
