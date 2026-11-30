import { ArrowLeft, LogOut, MoreVertical, Phone, Users, Video } from "lucide-react";
import type { UserProfile } from "../../services/userService";
import type { UserPresence } from "../../services/presenceService";
import type { GroupChat } from "../../services/groupChatService";
import type { CallType } from "../../services/callService";
import { GroupInviteCodeBadge } from "../groupChat";
import { formatLastSeen } from "../../utils/dateUtils";

type ChatHeaderProps =
  | {
      mode: "group";
      group: GroupChat;
      currentGroup: GroupChat;
      groupMenuOpen: boolean;
      onToggleGroupMenu: () => void;
      onLeaveGroup: () => void;
      onBack: () => void;
    }
  | {
      mode: "private";
      peer: UserProfile;
      presence: UserPresence | null;
      isCallActive: boolean;
      onStartCall: (type: CallType) => void;
      onBack: () => void;
    };

export function ChatHeader(props: ChatHeaderProps) {
  return (
    <header className="z-20 flex h-[60px] shrink-0 items-center justify-between border-b border-[#e9edef] dark:border-[#303d45] bg-[#f0f2f5] dark:bg-[#202c33] px-[18px] pl-5 max-[900px]:px-3 max-[640px]:px-2">
      <div className="flex min-w-0 items-center gap-[13px] max-[640px]:gap-2">
        <button
          type="button"
          onClick={props.onBack}
          aria-label="Back to chats"
          title="Back to chats"
          className="hidden h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] hover:bg-[#dfe5e7] dark:hover:bg-[#374650] max-[640px]:grid max-[640px]:h-8 max-[640px]:w-8"
        >
          <ArrowLeft size={21} />
        </button>

        {props.mode === "group" ? (
          <>
            <div className="grid h-[41px] w-[41px] shrink-0 place-items-center rounded-full bg-[#00a884]/15 text-[17px] font-medium text-[#00a884] max-[640px]:h-[35px] max-[640px]:w-[35px]">
              <Users size={20} />
            </div>

            <div className="min-w-0">
              <h2 className="m-0 overflow-hidden text-ellipsis whitespace-nowrap text-[16px] font-medium text-[#111b21] dark:text-[#e9edef] max-[640px]:text-sm">
                {props.group.name}
              </h2>
              <GroupInviteCodeBadge
                inviteCode={props.currentGroup.inviteCode ?? props.group.inviteCode}
                memberCount={
                  Object.keys(
                    props.currentGroup.participants ?? props.group.participants ?? {}
                  ).length
                }
              />
            </div>
          </>
        ) : (
          <>
            <div className="grid h-[41px] w-[41px] shrink-0 place-items-center rounded-full bg-[#d9fdd3] text-[17px] font-medium text-[#075e54] max-[640px]:h-[35px] max-[640px]:w-[35px]">
              {props.peer.username.charAt(0).toUpperCase() || "U"}
            </div>

            <div className="min-w-0">
              <h2 className="m-0 overflow-hidden text-ellipsis whitespace-nowrap text-[16px] font-medium text-[#111b21] dark:text-[#e9edef] max-[640px]:text-sm">
                {props.peer.username}
              </h2>

              <p className="mt-0.5 text-xs text-[#667781] dark:text-[#aebac1] max-[640px]:text-[10px]">
                {props.presence?.isOnline
                  ? "online"
                  : formatLastSeen(props.presence?.lastOnline ?? null)}
              </p>
            </div>
          </>
        )}
      </div>

      {props.mode === "group" ? (
        <div className="relative flex shrink-0 items-center gap-[6px] text-[#54656f] dark:text-[#aebac1] max-[900px]:gap-0 max-[640px]:gap-0">
          <button
            onClick={props.onToggleGroupMenu}
            className="grid h-10 w-10 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] transition-colors duration-150 hover:bg-[#f0f2f5] dark:hover:bg-[#374650] hover:text-[#202c33] dark:hover:text-white max-[640px]:h-8 max-[640px]:w-8"
            aria-label="More options"
            title="More options"
          >
            <MoreVertical size={20} />
          </button>

          {props.groupMenuOpen && (
            <div className="absolute right-0 top-full mt-1 z-30 min-w-[160px] rounded-lg bg-white dark:bg-[#233138] shadow-lg border border-[#e9edef] dark:border-[#303d45] py-1">
              <button
                onClick={props.onLeaveGroup}
                className="flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-4 py-2.5 text-sm text-red-500 hover:bg-[#f0f2f5] dark:hover:bg-[#182229]"
              >
                <LogOut size={16} />
                Leave Group
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex shrink-0 items-center gap-[6px] text-[#54656f] dark:text-[#aebac1] max-[900px]:gap-0 max-[640px]:gap-0">
          <button
            type="button"
            onClick={() => props.onStartCall("voice")}
            disabled={props.isCallActive}
            className="grid h-10 w-10 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] transition-colors duration-150 hover:bg-[#f0f2f5] dark:hover:bg-[#374650] hover:text-[#202c33] dark:hover:text-white disabled:cursor-not-allowed disabled:opacity-50 max-[640px]:h-8 max-[640px]:w-8"
            aria-label="Voice call"
            title="Voice call"
          >
            <Phone size={19} />
          </button>

          <button
            type="button"
            onClick={() => props.onStartCall("video")}
            disabled={props.isCallActive}
            className="grid h-10 w-10 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] transition-colors duration-150 hover:bg-[#f0f2f5] dark:hover:bg-[#374650] hover:text-[#202c33] dark:hover:text-white disabled:cursor-not-allowed disabled:opacity-50 max-[640px]:h-8 max-[640px]:w-8"
            aria-label="Video call"
            title="Video call"
          >
            <Video size={20} />
          </button>

          <button
            className="grid h-10 w-10 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] transition-colors duration-150 hover:bg-[#f0f2f5] dark:hover:bg-[#374650] hover:text-[#202c33] dark:hover:text-white max-[640px]:h-8 max-[640px]:w-8"
            aria-label="More options"
            title="More options"
          >
            <MoreVertical size={20} />
          </button>
        </div>
      )}
    </header>
  );
}
