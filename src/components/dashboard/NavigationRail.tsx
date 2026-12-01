import {
  Bell,
  BellOff,
  CircleUserRound,
  LogOut,
  MessageCircle,
  Settings,
  Users,
} from "lucide-react";
import { WhatsAppLogo } from "../WhatsAppLogo";
import ThemeToggle from "../themeToggle";
import type { NotificationPermissionState } from "../../services/notificationService";

export type SidebarTab = "chats" | "groups";

type NavigationRailProps = {
  sidebarTab: SidebarTab;
  totalPrivateUnread: number;
  totalGroupUnread: number;
  userLabel: string;
  userInitial: string;
  notificationPermission: NotificationPermissionState;
  notificationsMuted: boolean;
  onToggleNotifications: () => void;
  onSelectTab: (tab: SidebarTab) => void;
  onLogout: () => void;
};

export function NavigationRail({
  sidebarTab,
  totalPrivateUnread,
  totalGroupUnread,
  userLabel,
  userInitial,
  notificationPermission,
  notificationsMuted,
  onToggleNotifications,
  onSelectTab,
  onLogout,
}: NavigationRailProps) {
  return (
    <aside
      aria-label="Main navigation"
      className="z-10 flex flex-col items-center justify-between border-r border-[#dfe3e5] dark:border-[#303d45] bg-[#f0f2f5] dark:bg-[#202c33] py-[18px] pb-4 max-[900px]:pt-3 max-[640px]:py-3"
    >
      <div className="flex flex-col items-center gap-[18px] max-[640px]:gap-3">
        <div
          aria-label="WhatsApp"
          className="grid h-[42px] w-[42px] shrink-0 place-items-center text-[#00a884] max-[640px]:h-9 max-[640px]:w-9"
        >
          <WhatsAppLogo size={26} />
        </div>

        {/* Chats tab */}
        <button
          title="Chats"
          aria-label="Chats"
          onClick={() => onSelectTab("chats")}
          className={`relative grid h-[42px] w-[42px] shrink-0 cursor-pointer place-items-center rounded-xl transition-colors duration-150 max-[640px]:h-9 max-[640px]:w-9 ${
            sidebarTab === "chats"
              ? "bg-[#dfe5e7] dark:bg-[#374650] text-[#202c33] dark:text-[#e9edef] shadow-[inset_3px_0_0_#00a884]"
              : "text-[#54656f] dark:text-[#aebac1] hover:bg-[#dfe5e7] dark:hover:bg-[#374650] hover:text-[#202c33] dark:hover:text-white"
          }`}
        >
          <MessageCircle size={21} />
          {totalPrivateUnread > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#25d366] px-1 text-[10px] font-semibold text-white">
              {totalPrivateUnread > 99 ? "99+" : totalPrivateUnread}
            </span>
          )}
        </button>

        {/* Groups tab */}
        <button
          title="Groups"
          aria-label="Groups"
          onClick={() => onSelectTab("groups")}
          className={`relative grid h-[42px] w-[42px] shrink-0 cursor-pointer place-items-center rounded-xl transition-colors duration-150 max-[640px]:h-9 max-[640px]:w-9 ${
            sidebarTab === "groups"
              ? "bg-[#dfe5e7] dark:bg-[#374650] text-[#202c33] dark:text-[#e9edef] shadow-[inset_3px_0_0_#00a884]"
              : "text-[#54656f] dark:text-[#aebac1] hover:bg-[#dfe5e7] dark:hover:bg-[#374650] hover:text-[#202c33] dark:hover:text-white"
          }`}
        >
          <Users size={21} />
          {totalGroupUnread > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#25d366] px-1 text-[10px] font-semibold text-white">
              {totalGroupUnread > 99 ? "99+" : totalGroupUnread}
            </span>
          )}
        </button>

        <button
          title="Contacts"
          aria-label="Contacts"
          className="grid h-[42px] w-[42px] shrink-0 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] transition-colors duration-150 hover:bg-[#dfe5e7] dark:hover:bg-[#374650] hover:text-[#202c33] dark:hover:text-white max-[640px]:h-9 max-[640px]:w-9"
        >
          <CircleUserRound size={21} />
        </button>

        <button
          title="Settings"
          aria-label="Settings"
          className="grid h-[42px] w-[42px] shrink-0 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] transition-colors duration-150 hover:bg-[#dfe5e7] dark:hover:bg-[#374650] hover:text-[#202c33] dark:hover:text-white max-[640px]:h-9 max-[640px]:w-9"
        >
          <Settings size={21} />
        </button>
      </div>

      <div className="flex flex-col items-center gap-[18px] max-[640px]:gap-3">
        <div
          title={userLabel}
          className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-[#d9fdd3] text-sm font-semibold text-[#075e54] max-[640px]:h-[30px] max-[640px]:w-[30px]"
        >
          {userInitial}
        </div>

        <button
          type="button"
          onClick={onToggleNotifications}
          title={
            notificationPermission === "denied"
              ? "Notifications blocked in browser settings"
              : notificationsMuted
                ? "Notifications off — click to turn on"
                : notificationPermission === "default"
                  ? "Click to enable browser notifications"
                  : "Notifications on — click to turn off"
          }
          aria-label="Toggle notifications"
          className={`relative grid h-[42px] w-[42px] shrink-0 cursor-pointer place-items-center rounded-full transition-colors duration-150 hover:bg-[#dfe5e7] dark:hover:bg-[#374650] max-[640px]:h-9 max-[640px]:w-9 ${
            notificationsMuted
              ? "text-[#54656f] dark:text-[#aebac1]"
              : "text-[#00a884]"
          }`}
        >
          {notificationsMuted ? <BellOff size={20} /> : <Bell size={20} />}
          {!notificationsMuted && notificationPermission === "default" && (
            <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#00a884]" />
          )}
        </button>

        <ThemeToggle />

        <button
          onClick={onLogout}
          title="Logout"
          aria-label="Logout"
          className="grid h-[42px] w-[42px] shrink-0 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] transition-colors duration-150 hover:bg-[#dfe3e5] dark:hover:bg-[#374650] hover:text-[#202c33] dark:hover:text-white max-[640px]:h-9 max-[640px]:w-9"
        >
          <LogOut size={20} />
        </button>
      </div>
    </aside>
  );
}
