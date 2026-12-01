import { useCallback, useEffect, useRef, useState } from "react";
import type { UserProfile } from "../services/userService";
import type { ActiveChat } from "../services/chatService";
import type { GroupChat } from "../services/groupChatService";
import type { CallSession } from "../services/callService";
import {
  getNotificationPermission,
  playNotificationSound,
  requestNotificationPermission,
  showBrowserNotification,
  type NotificationPermissionState,
} from "../services/notificationService";
import { registerFcmToken, removeFcmToken } from "../services/fcmService";
import type { InAppNotification } from "../components/dashboard/NotificationToast";

type SnapshotEntry = {
  lastMessageAt: number;
  unreadCount: number;
};

type UseNotificationsParams = {
  currentUserId: string | undefined;
  users: UserProfile[];
  activeChats: ActiveChat[];
  userGroups: GroupChat[];
  selectedChat: UserProfile | null;
  selectedGroup: GroupChat | null;
  activeCall: CallSession | null;
  onSelectPrivateChat: (profile: UserProfile) => void;
  onSelectGroup: (group: GroupChat) => void;
};

const INITIAL_HYDRATION_MS = 1500;
const TOAST_DURATION_MS = 4000;
const NOTIFICATIONS_MUTED_KEY = "chatspace_notifications_muted";

export function useNotifications({
  currentUserId,
  users,
  activeChats,
  userGroups,
  selectedChat,
  selectedGroup,
  activeCall,
  onSelectPrivateChat,
  onSelectGroup,
}: UseNotificationsParams) {
  const [permission, setPermission] = useState<NotificationPermissionState>(
    getNotificationPermission
  );
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(NOTIFICATIONS_MUTED_KEY) === "true";
  });
  const [toast, setToast] = useState<InAppNotification | null>(null);

  const readyAtRef = useRef<number>(Date.now() + INITIAL_HYDRATION_MS);
  const prevPrivateRef = useRef<Map<string, SnapshotEntry>>(new Map());
  const prevGroupRef = useRef<Map<string, SnapshotEntry>>(new Map());
  const notifiedCallIdRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((nextToast: InAppNotification) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(nextToast);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, TOAST_DURATION_MS);
  }, []);

  // Live-sync React permission state with browser settings
  useEffect(() => {
    const syncPermission = () => {
      setPermission(getNotificationPermission());
    };

    window.addEventListener("focus", syncPermission);
    document.addEventListener("visibilitychange", syncPermission);

    let permissionStatus: PermissionStatus | null = null;
    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "notifications" })
        .then((status) => {
          permissionStatus = status;
          status.onchange = syncPermission;
        })
        .catch(() => {
          // Ignore browsers that don't support querying 'notifications'
        });
    }

    return () => {
      window.removeEventListener("focus", syncPermission);
      document.removeEventListener("visibilitychange", syncPermission);
      if (permissionStatus) {
        permissionStatus.onchange = null;
      }
    };
  }, []);

  const isNotificationsOff = isMuted || permission === "denied";

  // Sync FCM token in RTDB when notifications are allowed & unmuted
  useEffect(() => {
    if (!currentUserId) return;

    if (permission === "granted" && !isMuted) {
      void registerFcmToken(currentUserId);
    } else {
      void removeFcmToken(currentUserId);
    }
  }, [currentUserId, permission, isMuted]);

  const toggleNotifications = useCallback(async () => {
    const currentBrowserPerm = getNotificationPermission();
    setPermission(currentBrowserPerm);

    if (currentBrowserPerm === "denied") {
      dismissToast();
      showToast({
        id: `perm_blocked_${Date.now()}`,
        title: "Notifications Blocked",
        body: "Enable notifications from your browser's address bar site settings.",
      });
      return;
    }

    if (currentBrowserPerm === "default") {
      const nextPermission = await requestNotificationPermission();
      setPermission(nextPermission);
      if (nextPermission === "granted") {
        setIsMuted(false);
        window.localStorage.setItem(NOTIFICATIONS_MUTED_KEY, "false");
      } else {
        dismissToast();
      }
      return;
    }

    // permission === "granted": toggle in-app mute state
    if (!isMuted) {
      setIsMuted(true);
      window.localStorage.setItem(NOTIFICATIONS_MUTED_KEY, "true");
      dismissToast();
    } else {
      setIsMuted(false);
      window.localStorage.setItem(NOTIFICATIONS_MUTED_KEY, "false");
    }
  }, [isMuted, dismissToast, showToast]);

  // Reset tracking when user changes
  useEffect(() => {
    readyAtRef.current = Date.now() + INITIAL_HYDRATION_MS;
    prevPrivateRef.current.clear();
    prevGroupRef.current.clear();
    notifiedCallIdRef.current = null;
    dismissToast();
  }, [currentUserId, dismissToast]);

  // Update browser tab title with total unread count
  useEffect(() => {
    const privateUnread = activeChats.reduce(
      (sum, c) => sum + (c.unreadCount ?? 0),
      0
    );
    const groupUnread = userGroups.reduce(
      (sum, g) => sum + (g.unreadCount ?? 0),
      0
    );
    const totalUnread = privateUnread + groupUnread;

    document.title = totalUnread > 0 ? `(${totalUnread}) ChatSpace` : "ChatSpace";
  }, [activeChats, userGroups]);

  useEffect(() => {
    return () => {
      document.title = "ChatSpace";
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Watch private chats for genuinely new incoming messages
  useEffect(() => {
    if (!currentUserId) return;

    const isHydrated = Date.now() >= readyAtRef.current;

    activeChats.forEach((chat) => {
      const prev = prevPrivateRef.current.get(chat.otherUserId);
      const isNewIncoming =
        isHydrated &&
        chat.unreadCount > 0 &&
        (!prev ||
          chat.lastMessageAt > prev.lastMessageAt ||
          chat.unreadCount > prev.unreadCount);

      prevPrivateRef.current.set(chat.otherUserId, {
        lastMessageAt: chat.lastMessageAt,
        unreadCount: chat.unreadCount,
      });

      if (!isNewIncoming || isNotificationsOff) return;

      const isCurrentlyViewing =
        selectedChat?.uid === chat.otherUserId && !document.hidden;
      if (isCurrentlyViewing) return;

      const sender = users.find((u) => u.uid === chat.otherUserId);
      const title = sender?.username ?? "New message";
      const body = chat.lastMessage || "Sent an attachment";

      playNotificationSound();

      const openChat = () => {
        if (sender) onSelectPrivateChat(sender);
      };

      if (document.hidden) {
        showBrowserNotification({
          title,
          body,
          tag: `private_${chat.otherUserId}`,
          onClick: openChat,
        });
      } else {
        showToast({
          id: `private_${chat.otherUserId}_${chat.lastMessageAt}`,
          title,
          body,
          isGroup: false,
          onClick: openChat,
        });
      }
    });
  }, [
    activeChats,
    currentUserId,
    users,
    selectedChat?.uid,
    onSelectPrivateChat,
    showToast,
    isNotificationsOff,
  ]);

  // Watch groups for genuinely new incoming messages
  useEffect(() => {
    if (!currentUserId) return;

    const isHydrated = Date.now() >= readyAtRef.current;

    userGroups.forEach((group) => {
      const unreadCount = group.unreadCount ?? 0;
      const prev = prevGroupRef.current.get(group.id);
      const isNewIncoming =
        isHydrated &&
        unreadCount > 0 &&
        (!prev ||
          group.lastMessageAt > prev.lastMessageAt ||
          unreadCount > prev.unreadCount);

      prevGroupRef.current.set(group.id, {
        lastMessageAt: group.lastMessageAt,
        unreadCount,
      });

      if (!isNewIncoming || isNotificationsOff) return;

      const isCurrentlyViewing =
        selectedGroup?.id === group.id && !document.hidden;
      if (isCurrentlyViewing) return;

      const sender = users.find((u) => u.uid === group.lastMessageSender);
      const senderLabel = sender ? `${sender.username}: ` : "";
      const body = `${senderLabel}${group.lastMessage || "New message"}`;

      playNotificationSound();

      const openGroup = () => onSelectGroup(group);

      if (document.hidden) {
        showBrowserNotification({
          title: group.name,
          body,
          tag: `group_${group.id}`,
          onClick: openGroup,
        });
      } else {
        showToast({
          id: `group_${group.id}_${group.lastMessageAt}`,
          title: group.name,
          body,
          isGroup: true,
          onClick: openGroup,
        });
      }
    });
  }, [
    userGroups,
    currentUserId,
    users,
    selectedGroup?.id,
    onSelectGroup,
    showToast,
    isNotificationsOff,
  ]);

  // Notify on incoming voice/video call when tab is in background
  useEffect(() => {
    if (
      isNotificationsOff ||
      !currentUserId ||
      !activeCall ||
      activeCall.status !== "ringing" ||
      activeCall.calleeId !== currentUserId ||
      notifiedCallIdRef.current === activeCall.id
    ) {
      return;
    }

    notifiedCallIdRef.current = activeCall.id;
    playNotificationSound();

    if (document.hidden) {
      const callLabel =
        activeCall.callType === "video" ? "video call" : "voice call";
      showBrowserNotification({
        title: `Incoming ${callLabel}`,
        body: `${activeCall.callerName} is calling you`,
        tag: `call_${activeCall.id}`,
      });
    }
  }, [activeCall, currentUserId, isNotificationsOff]);

  return {
    permission,
    isMuted: isNotificationsOff,
    toast,
    dismissToast,
    toggleNotifications,
  };
}
