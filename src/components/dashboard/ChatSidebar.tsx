import { ArrowLeft, LogIn, Plus, Search, Users } from "lucide-react";
import type { UserProfile } from "../../services/userService";
import type { ActiveChat } from "../../services/chatService";
import type { GroupChat } from "../../services/groupChatService";
import { formatChatTime } from "../../utils/dateUtils";
import type { SidebarTab } from "./NavigationRail";

type ChatSidebarProps = {
  sidebarTab: SidebarTab;
  isNewChatOpen: boolean;
  isConversationOpen: boolean;
  searchText: string;
  displayedUsers: UserProfile[];
  activeChats: ActiveChat[];
  filteredGroups: GroupChat[];
  selectedChatId: string | null;
  selectedGroupId: string | null;
  loggedInLabel: string;
  onSearchChange: (value: string) => void;
  onToggleNewChat: (open: boolean) => void;
  onOpenCreateGroup: () => void;
  onOpenJoinGroup: () => void;
  onSelectChat: (profile: UserProfile) => void;
  onSelectGroup: (group: GroupChat) => void;
  getSenderName: (senderId: string) => string;
};

export function ChatSidebar({
  sidebarTab,
  isNewChatOpen,
  isConversationOpen,
  searchText,
  displayedUsers,
  activeChats,
  filteredGroups,
  selectedChatId,
  selectedGroupId,
  loggedInLabel,
  onSearchChange,
  onToggleNewChat,
  onOpenCreateGroup,
  onOpenJoinGroup,
  onSelectChat,
  onSelectGroup,
  getSenderName,
}: ChatSidebarProps) {
  return (
    <section
      className={`flex min-w-0 flex-col overflow-hidden border-r border-[#e9edef] dark:border-[#303d45] bg-white dark:bg-[#111b21] max-[640px]:border-r-0 ${
        isConversationOpen ? "max-[640px]:hidden" : "max-[640px]:flex"
      }`}
    >
      <header className="flex h-[60px] shrink-0 items-center justify-between px-5 max-[900px]:px-3 max-[640px]:px-3">
        <h1 className="m-0 text-[21px] font-bold tracking-normal text-[#111b21] dark:text-[#e9edef] max-[900px]:text-lg max-[640px]:text-lg">
          {sidebarTab === "groups"
            ? "Groups"
            : isNewChatOpen
              ? "New Chat"
              : "WhatsApp"}
        </h1>

        {sidebarTab === "groups" ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onOpenJoinGroup}
              aria-label="Join group"
              title="Join group"
              className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] transition-colors duration-150 hover:bg-[#f0f2f5] dark:hover:bg-[#202c33] hover:text-[#202c33] dark:hover:text-white max-[640px]:h-9 max-[640px]:w-9"
            >
              <LogIn size={19} />
            </button>
            <button
              type="button"
              onClick={onOpenCreateGroup}
              aria-label="Create group"
              title="Create group"
              className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] transition-colors duration-150 hover:bg-[#f0f2f5] dark:hover:bg-[#202c33] hover:text-[#202c33] dark:hover:text-white max-[640px]:h-9 max-[640px]:w-9"
            >
              <Plus size={21} />
            </button>
          </div>
        ) : isNewChatOpen ? (
          <button
            type="button"
            onClick={() => onToggleNewChat(false)}
            aria-label="Back to chats"
            title="Back to chats"
            className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] transition-colors duration-150 hover:bg-[#f0f2f5] dark:hover:bg-[#202c33] hover:text-[#202c33] dark:hover:text-white max-[640px]:h-9 max-[640px]:w-9"
          >
            <ArrowLeft size={21} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onToggleNewChat(true)}
            aria-label="New chat"
            title="New chat"
            className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] transition-colors duration-150 hover:bg-[#f0f2f5] dark:hover:bg-[#202c33] hover:text-[#202c33] dark:hover:text-white max-[640px]:h-9 max-[640px]:w-9"
          >
            <Plus size={21} />
          </button>
        )}
      </header>

      {/* Search */}
      <div className="px-3 pt-1 pb-3 max-[640px]:px-2">
        <label className="flex h-9 items-center gap-3 rounded-lg bg-[#f0f2f5] dark:bg-[#202c33] px-3 text-[#667781] dark:text-[#aebac1] transition-shadow duration-150 focus-within:shadow-[0_0_0_1px_#b7c3c9] max-[640px]:gap-2 max-[640px]:px-2">
          <Search size={17} aria-hidden="true" className="shrink-0" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              sidebarTab === "groups"
                ? "Search groups"
                : "Search or start a new chat"
            }
            aria-label="Search"
            className="w-full min-w-0 border-0 bg-transparent p-0 text-[13px] text-[#111b21] dark:text-[#e9edef] outline-none placeholder:text-[#667781] dark:placeholder:text-[#8696a0] placeholder:opacity-100"
          />
        </label>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto [scrollbar-color:#c7cdd0_transparent] [scrollbar-width:thin]">
        {sidebarTab === "groups" ? (
          filteredGroups.length > 0 ? (
            filteredGroups.map((group) => (
              <button
                key={group.id}
                onClick={() => onSelectGroup(group)}
                className={`flex min-h-[76px] w-full cursor-pointer items-center gap-[13px] border-0 border-b border-[#f0f2f5] dark:border-[#202c33] px-[14px] py-[10px] text-left transition-colors duration-150 max-[640px]:gap-2 max-[640px]:px-2 ${
                  selectedGroupId === group.id
                    ? "bg-[#f0f2f5] dark:bg-[#2a3942]"
                    : "bg-white dark:bg-[#111b21] hover:bg-[#f5f6f6] dark:hover:bg-[#202c33]"
                }`}
              >
                <div className="grid h-[49px] w-[49px] shrink-0 place-items-center rounded-full bg-[#00a884]/15 text-[19px] font-medium text-[#00a884] max-[900px]:h-[42px] max-[900px]:w-[42px] max-[640px]:h-[38px] max-[640px]:w-[38px] max-[640px]:text-base">
                  <Users size={22} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 max-[640px]:gap-1">
                    <h3 className="m-0 min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-[16px] font-medium text-[#111b21] dark:text-[#e9edef] max-[640px]:text-sm">
                      {group.name}
                    </h3>

                    <div className="flex shrink-0 items-center gap-2 max-[640px]:gap-1">
                      <span className="whitespace-nowrap text-xs text-[#8696a0] max-[640px]:text-[10px]">
                        {formatChatTime(group.lastMessageAt)}
                      </span>

                      {(group.unreadCount ?? 0) > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#25d366] px-[6px] text-[11px] font-semibold text-white max-[640px]:h-[18px] max-[640px]:min-w-[18px] max-[640px]:px-1">
                          {group.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="mt-1 overflow-hidden text-ellipsis whitespace-nowrap text-[13px] text-[#667781] dark:text-[#aebac1] max-[640px]:text-[11px]">
                    {group.lastMessage
                      ? `${getSenderName(group.lastMessageSender)}: ${group.lastMessage}`
                      : group.description || "No messages yet"}
                  </p>
                </div>
              </button>
            ))
          ) : (
            <div className="px-[18px] py-[30px] text-center text-[13px] text-[#8696a0]">
              {searchText
                ? "No groups found"
                : "No groups yet. Create or join one!"}
            </div>
          )
        ) : displayedUsers.length > 0 ? (
          displayedUsers.map((profile) => {
            const chat = activeChats.find(
              (item) => item.otherUserId === profile.uid
            );

            return (
              <button
                key={profile.uid}
                onClick={() => onSelectChat(profile)}
                className={`flex min-h-[76px] w-full cursor-pointer items-center gap-[13px] border-0 border-b border-[#f0f2f5] dark:border-[#202c33] px-[14px] py-[10px] text-left transition-colors duration-150 max-[640px]:gap-2 max-[640px]:px-2 ${
                  selectedChatId === profile.uid
                    ? "bg-[#f0f2f5] dark:bg-[#2a3942]"
                    : "bg-white dark:bg-[#111b21] hover:bg-[#f5f6f6] dark:hover:bg-[#202c33]"
                }`}
              >
                <div className="grid h-[49px] w-[49px] shrink-0 place-items-center rounded-full bg-[#d9fdd3] text-[19px] font-medium text-[#075e54] max-[900px]:h-[42px] max-[900px]:w-[42px] max-[640px]:h-[38px] max-[640px]:w-[38px] max-[640px]:text-base">
                  {profile.username.charAt(0).toUpperCase() || "U"}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 max-[640px]:gap-1">
                    <h3 className="m-0 min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-[16px] font-medium text-[#111b21] dark:text-[#e9edef] max-[640px]:text-sm">
                      {profile.username}
                    </h3>

                    {!isNewChatOpen && chat && (
                      <div className="flex shrink-0 items-center gap-2 max-[640px]:gap-1">
                        <span className="whitespace-nowrap text-xs text-[#8696a0] max-[640px]:text-[10px]">
                          {formatChatTime(chat.lastMessageAt)}
                        </span>

                        {chat.unreadCount > 0 && (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#25d366] px-[6px] text-[11px] font-semibold text-white max-[640px]:h-[18px] max-[640px]:min-w-[18px] max-[640px]:px-1">
                            {chat.unreadCount}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="mt-1 overflow-hidden text-ellipsis whitespace-nowrap text-[13px] text-[#667781] dark:text-[#aebac1] max-[640px]:text-[11px]">
                    {isNewChatOpen
                      ? "Start a conversation"
                      : chat?.lastMessage || ""}
                  </p>
                </div>
              </button>
            );
          })
        ) : (
          <div className="px-[18px] py-[30px] text-center text-[13px] text-[#8696a0]">
            {searchText
              ? "No users found"
              : isNewChatOpen
                ? "No registered users yet"
                : "No conversations yet"}
          </div>
        )}
      </div>

      {/* Account footer */}
      <footer className="flex min-h-[50px] items-center gap-[9px] border-t border-[#e9edef] dark:border-[#303d45] bg-[#f8f9fa] dark:bg-[#202c33] px-[15px] text-[11px] text-[#667781] dark:text-[#aebac1] max-[640px]:px-2">
        <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-[#00a884]" />
        <span className="overflow-hidden text-ellipsis whitespace-nowrap">
          Logged in as {loggedInLabel}
        </span>
      </footer>
    </section>
  );
}
