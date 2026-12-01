import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";
import { useVoiceRecorder } from "../hooks/useVoiceRecorder";
import { useCallManager } from "../hooks/useCallManager";
import { useNotifications } from "../hooks/useNotifications";

import {
  subscribeToUsers,
  type UserProfile,
} from "../services/userService";
import {
  getOrCreatePrivateChat,
  sendMessage,
  subscribeToMessages,
  subscribeToActiveChatUserIds,
  markChatAsRead,
  subscribeToUserLastReadAt,
  type ChatMessage,
  type ActiveChat,
} from "../services/chatService";
import {
  createGroupChat,
  getGroupInfo,
  joinGroupByInviteCode,
  leaveGroup,
  subscribeToUserGroups,
  subscribeToGroupMessages,
  sendGroupMessage,
  markGroupAsRead,
  type GroupChat,
  type GroupMessage,
} from "../services/groupChatService";
import {
  subscribeToUserPresence,
  type UserPresence,
} from "../services/presenceService";
import {
  uploadChatMedia,
  detectMediaType,
  getMediaPreviewLabel,
  type MediaAttachment,
} from "../services/storageService";
import { triggerPushNotification } from "../services/fcmService";

import { CreateGroupModal, JoinGroupModal } from "./groupChat";
import { WhatsAppLogo } from "./WhatsAppLogo";
import { VoiceCallModal } from "./VoiceCallModal";
import { NavigationRail, type SidebarTab } from "./dashboard/NavigationRail";
import { ChatSidebar } from "./dashboard/ChatSidebar";
import { ChatHeader } from "./dashboard/ChatHeader";
import { MessageList } from "./dashboard/MessageList";
import { MessageComposer } from "./dashboard/MessageComposer";
import { NotificationToast } from "./dashboard/NotificationToast";
import {
  ImageLightboxModal,
  MessageInfoModal,
} from "./dashboard/DashboardModals";

function Dashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Private chat state
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [selectedChat, setSelectedChat] = useState<UserProfile | null>(null);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState("");
  const [searchText, setSearchText] = useState("");
  const [activeChats, setActiveChats] = useState<ActiveChat[]>([]);
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [selectedUserPresence, setSelectedUserPresence] =
    useState<UserPresence | null>(null);
  const [otherUserLastReadAt, setOtherUserLastReadAt] = useState(0);
  const [dashboardError, setDashboardError] = useState("");

  // Group chat state
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("chats");
  const [userGroups, setUserGroups] = useState<GroupChat[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<GroupChat | null>(null);
  const [groupMessages, setGroupMessages] = useState<GroupMessage[]>([]);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isJoinGroupOpen, setIsJoinGroupOpen] = useState(false);
  const [groupMenuOpen, setGroupMenuOpen] = useState(false);
  const [selectedMessageInfo, setSelectedMessageInfo] =
    useState<GroupMessage | null>(null);

  // Media upload state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);

  const clearSelectedFile = useCallback(() => {
    setFilePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setSelectedFile(null);
    setUploadProgress(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  const handleUploadStateChange = useCallback(
    (uploading: boolean, progress: number | null) => {
      setIsUploading(uploading);
      setUploadProgress(progress);
    },
    []
  );

  const {
    isRecording,
    recordingSeconds,
    startVoiceRecording,
    stopAndSendVoiceRecording,
    cancelVoiceRecording,
  } = useVoiceRecorder({
    userId: user?.uid,
    activeChatId,
    selectedGroupId: selectedGroup?.id ?? null,
    isUploading,
    onBeforeStart: clearSelectedFile,
    onUploadStateChange: handleUploadStateChange,
    onError: setDashboardError,
  });

  const {
    activeCall,
    isCallMuted,
    isCameraOff,
    hasLocalVideo,
    hasRemoteVideo,
    callError,
    handleStartCall,
    handleAcceptCall,
    handleRejectCall,
    handleEndCall,
    handleToggleCallMute,
    handleToggleCamera,
    playLocalVideo,
    playRemoteVideo,
  } = useCallManager({
    user,
    selectedChat,
    onDashboardError: setDashboardError,
  });

  // ── Subscriptions ──────────────────────────────────────────────

  useEffect(() => {
    const unsubscribe = subscribeToUsers((allUsers) => {
      setUsers(allUsers.filter((profile) => profile.uid !== user?.uid));
    });
    return () => unsubscribe();
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) return;
    const unsubscribe = subscribeToActiveChatUserIds(user.uid, (chats) => {
      setActiveChats(
        [...chats].sort((a, b) => b.lastMessageAt - a.lastMessageAt)
      );
    });
    return () => unsubscribe();
  }, [user?.uid]);

  useEffect(() => {
    if (!selectedChat?.uid) return;
    const unsubscribe = subscribeToUserPresence(
      selectedChat.uid,
      setSelectedUserPresence
    );
    return () => unsubscribe();
  }, [selectedChat?.uid]);

  useEffect(() => {
    if (!selectedChat?.uid || !activeChatId) return;
    const unsubscribe = subscribeToUserLastReadAt(
      selectedChat.uid,
      activeChatId,
      setOtherUserLastReadAt
    );
    return () => unsubscribe();
  }, [selectedChat?.uid, activeChatId]);

  useEffect(() => {
    if (!activeChatId || !user?.uid) return;
    const unsubscribe = subscribeToMessages(activeChatId, (newMessages) => {
      setMessages(newMessages);
      const latestMessage = newMessages[newMessages.length - 1];
      if (latestMessage && latestMessage.senderId !== user.uid) {
        markChatAsRead(user.uid, activeChatId);
      }
    });
    return () => unsubscribe();
  }, [activeChatId, user?.uid]);

  useEffect(() => {
    if (!user?.uid) return;
    const unsubscribe = subscribeToUserGroups(user.uid, setUserGroups);
    return () => unsubscribe();
  }, [user?.uid]);

  const selectedGroupId = selectedGroup?.id ?? null;

  useEffect(() => {
    if (!selectedGroupId || !user?.uid) return;
    const unsubscribe = subscribeToGroupMessages(selectedGroupId, (msgs) => {
      setGroupMessages(msgs);
      const latestMessage = msgs[msgs.length - 1];
      if (
        latestMessage &&
        !latestMessage.isSystem &&
        latestMessage.senderId !== user.uid
      ) {
        markGroupAsRead(user.uid, selectedGroupId);
      }
    });
    return () => unsubscribe();
  }, [selectedGroupId, user?.uid]);

  // ── Handlers ───────────────────────────────────────────────────

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const resetConversationTransientState = useCallback(() => {
    setSelectedUserPresence(null);
    setDashboardError("");
    setGroupMenuOpen(false);
    clearSelectedFile();
    cancelVoiceRecording();
  }, [clearSelectedFile, cancelVoiceRecording]);

  const handleSelectChat = useCallback(
    async (profile: UserProfile) => {
      if (!user) return;
      setSidebarTab("chats");
      setSelectedChat(profile);
      setSelectedGroup(null);
      setIsNewChatOpen(false);
      setSearchText("");
      setActiveChatId(null);
      setMessages([]);
      setOtherUserLastReadAt(0);
      resetConversationTransientState();

      try {
        const chatId = await getOrCreatePrivateChat(user.uid, profile.uid);
        await markChatAsRead(user.uid, chatId);
        setActiveChatId(chatId);
      } catch (error) {
        console.error("Error opening chat:", error);
        setDashboardError("Failed to open conversation. Please try again.");
      }
    },
    [user, resetConversationTransientState]
  );

  const handleSelectGroup = useCallback(
    (group: GroupChat) => {
      setSidebarTab("groups");
      setSelectedGroup(group);
      setSelectedChat(null);
      setActiveChatId(null);
      setMessages([]);
      setOtherUserLastReadAt(0);
      setSearchText("");
      resetConversationTransientState();

      if (user?.uid) {
        markGroupAsRead(user.uid, group.id).catch((err) => {
          console.error("Error marking group as read:", err);
        });
      }
    },
    [user?.uid, resetConversationTransientState]
  );

  const { permission, isMuted, toast, dismissToast, toggleNotifications } =
    useNotifications({
      currentUserId: user?.uid,
      users,
      activeChats,
      userGroups,
      selectedChat,
      selectedGroup,
      activeCall,
      onSelectPrivateChat: handleSelectChat,
      onSelectGroup: handleSelectGroup,
    });

  const handleBackToChats = () => {
    setSelectedChat(null);
    setSelectedGroup(null);
    setActiveChatId(null);
    setOtherUserLastReadAt(0);
    resetConversationTransientState();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setDashboardError("File size cannot exceed 10 MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setDashboardError("");
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);

    setSelectedFile(file);
    const mediaType = detectMediaType(file.type);
    setFilePreviewUrl(
      mediaType === "image" || mediaType === "video"
        ? URL.createObjectURL(file)
        : null
    );
  };

  const handleSendActiveMessage = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedMessage = message.trim();
    const targetId = selectedGroup?.id ?? activeChatId;

    if ((!trimmedMessage && !selectedFile) || !user || !targetId || isUploading) {
      return;
    }

    if (trimmedMessage.length > 5000) {
      setDashboardError("Message cannot exceed 5000 characters.");
      return;
    }

    setDashboardError("");

    try {
      let media: MediaAttachment | undefined;
      if (selectedFile) {
        setIsUploading(true);
        setUploadProgress(0);
        media = await uploadChatMedia(targetId, selectedFile, setUploadProgress);
      }

      const previewText =
        trimmedMessage || (media ? getMediaPreviewLabel(media) : "New message");
      const senderLabel =
        user.displayName || user.email || user.phoneNumber || "New message";

      if (selectedGroup) {
        await sendGroupMessage(
          selectedGroup.id,
          user.uid,
          trimmedMessage,
          false,
          media
        );

        const receiverIds = Object.keys(
          currentGroup?.participants ?? selectedGroup.participants ?? {}
        ).filter((uid) => uid !== user.uid);

        void triggerPushNotification({
          receiverIds,
          title: selectedGroup.name,
          body: `${senderLabel}: ${previewText}`,
          tag: `group_${selectedGroup.id}`,
        });
      } else if (activeChatId) {
        await sendMessage(activeChatId, user.uid, trimmedMessage, media);

        if (selectedChat) {
          void triggerPushNotification({
            receiverIds: [selectedChat.uid],
            title: senderLabel,
            body: previewText,
            tag: `private_${user.uid}`,
          });
        }
      }

      setMessage("");
      clearSelectedFile();
    } catch (error) {
      console.error("Error sending message:", error);
      setDashboardError(
        error instanceof Error
          ? error.message
          : "Failed to send message. Please try again."
      );
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
    }
  };

  const openGroupAfterJoinOrCreate = async (groupId: string) => {
    const info = await getGroupInfo(groupId);
    if (info) {
      setSidebarTab("groups");
      setSelectedGroup(info);
      setSelectedChat(null);
      setActiveChatId(null);
    }
  };

  const handleCreateGroup = async (
    name: string,
    description: string,
    memberIds: string[]
  ) => {
    if (!user) return;
    const groupId = await createGroupChat(user.uid, name, description, memberIds);
    await openGroupAfterJoinOrCreate(groupId);
  };

  const handleJoinGroup = async (inviteCode: string) => {
    if (!user) return;
    const { groupId } = await joinGroupByInviteCode(user.uid, inviteCode);
    await openGroupAfterJoinOrCreate(groupId);
  };

  const handleLeaveGroup = async () => {
    if (!user || !selectedGroup) return;
    try {
      await leaveGroup(user.uid, selectedGroup.id);
      setSelectedGroup(null);
      setGroupMenuOpen(false);
    } catch (error) {
      console.error("Error leaving group:", error);
      setDashboardError("Failed to leave group.");
    }
  };

  // ── Derived data ───────────────────────────────────────────────

  const filteredUsers = users.filter(
    (profile) =>
      activeChats.some((chat) => chat.otherUserId === profile.uid) &&
      profile.username.toLowerCase().includes(searchText.toLowerCase())
  );

  const newChatFilteredUsers = users.filter((profile) =>
    profile.username.toLowerCase().includes(searchText.toLowerCase())
  );

  const sortedUsers = [...filteredUsers].sort((a, b) => {
    const chatA = activeChats.find((chat) => chat.otherUserId === a.uid);
    const chatB = activeChats.find((chat) => chat.otherUserId === b.uid);
    return (chatB?.lastMessageAt ?? 0) - (chatA?.lastMessageAt ?? 0);
  });

  const displayedUsers = isNewChatOpen ? newChatFilteredUsers : sortedUsers;

  const filteredGroups = userGroups.filter((g) =>
    g.name.toLowerCase().includes(searchText.toLowerCase())
  );

  const getSenderName = (senderId: string) => {
    if (senderId === user?.uid) return "You";
    return users.find((p) => p.uid === senderId)?.username ?? "Unknown";
  };

  const isConversationOpen = selectedChat !== null || selectedGroup !== null;
  const totalPrivateUnread = activeChats.reduce(
    (sum, chat) => sum + (chat.unreadCount ?? 0),
    0
  );
  const totalGroupUnread = userGroups.reduce(
    (sum, group) => sum + (group.unreadCount ?? 0),
    0
  );
  const currentGroup = selectedGroup
    ? (userGroups.find((g) => g.id === selectedGroup.id) ?? selectedGroup)
    : null;

  return (
    <div className="grid h-dvh min-h-93.75 min-w-93.75 w-full grid-cols-[64px_minmax(300px,31%)_minmax(0,1fr)] overflow-hidden bg-[#f0f2f5] dark:bg-[#111b21] font-[Arial,Helvetica,sans-serif] text-sm leading-[1.4] text-[#111b21] dark:text-[#e9edef] max-[900px]:grid-cols-[56px_minmax(260px,36%)_minmax(0,1fr)] max-[640px]:grid-cols-[48px_minmax(0,1fr)]">
      <NavigationRail
        sidebarTab={sidebarTab}
        totalPrivateUnread={totalPrivateUnread}
        totalGroupUnread={totalGroupUnread}
        userLabel={user?.displayName || user?.email || "User"}
        userInitial={
          user?.displayName?.charAt(0) ||
          user?.email?.charAt(0)?.toUpperCase() ||
          "U"
        }
        notificationPermission={permission}
        notificationsMuted={isMuted}
        onToggleNotifications={toggleNotifications}
        onSelectTab={(tab) => {
          setSidebarTab(tab);
          setIsNewChatOpen(false);
          setSearchText("");
        }}
        onLogout={handleLogout}
      />

      <ChatSidebar
        sidebarTab={sidebarTab}
        isNewChatOpen={isNewChatOpen}
        isConversationOpen={isConversationOpen}
        searchText={searchText}
        displayedUsers={displayedUsers}
        activeChats={activeChats}
        filteredGroups={filteredGroups}
        selectedChatId={selectedChat?.uid ?? null}
        selectedGroupId={selectedGroup?.id ?? null}
        loggedInLabel={user?.displayName || user?.email || ""}
        onSearchChange={setSearchText}
        onToggleNewChat={(open) => {
          setIsNewChatOpen(open);
          setSearchText("");
        }}
        onOpenCreateGroup={() => setIsCreateGroupOpen(true)}
        onOpenJoinGroup={() => setIsJoinGroupOpen(true)}
        onSelectChat={handleSelectChat}
        onSelectGroup={handleSelectGroup}
        getSenderName={getSenderName}
      />

      {/* ═══ Conversation pane ═══ */}
      <main
        className={`relative flex min-w-0 flex-col overflow-hidden bg-[#efeae2] dark:bg-[#0b141a] bg-[radial-gradient(rgba(17,27,33,0.045)_0.7px,transparent_0.7px)] dark:bg-none bg-[length:18px_18px] ${
          isConversationOpen ? "max-[640px]:flex" : "max-[640px]:hidden"
        }`}
      >
        {selectedGroup && currentGroup ? (
          <>
            <ChatHeader
              mode="group"
              group={selectedGroup}
              currentGroup={currentGroup}
              groupMenuOpen={groupMenuOpen}
              onToggleGroupMenu={() => setGroupMenuOpen((prev) => !prev)}
              onLeaveGroup={handleLeaveGroup}
              onBack={handleBackToChats}
            />

            {selectedGroup.description && (
              <div className="z-10 border-b border-[#e9edef] dark:border-[#303d45] bg-[#f8f9fa] dark:bg-[#1a2730] px-5 py-2 text-xs text-[#667781] dark:text-[#aebac1]">
                {selectedGroup.description}
              </div>
            )}

            <MessageList
              mode="group"
              messages={groupMessages}
              currentUserId={user?.uid ?? ""}
              currentGroup={currentGroup}
              groupName={selectedGroup.name}
              getSenderName={getSenderName}
              onImageClick={setLightboxImageUrl}
              onSelectMessageInfo={setSelectedMessageInfo}
            />

            {dashboardError && (
              <div className="absolute bottom-[75px] left-1/2 z-20 -translate-x-1/2 rounded-lg bg-red-100 px-4 py-2 text-sm text-red-700 shadow">
                {dashboardError}
              </div>
            )}

            <MessageComposer
              message={message}
              selectedFile={selectedFile}
              filePreviewUrl={filePreviewUrl}
              isUploading={isUploading}
              uploadProgress={uploadProgress}
              isRecording={isRecording}
              recordingSeconds={recordingSeconds}
              isDisabled={false}
              onMessageChange={setMessage}
              onSubmit={handleSendActiveMessage}
              onAttachClick={() => fileInputRef.current?.click()}
              onClearSelectedFile={clearSelectedFile}
              onStartVoiceRecording={startVoiceRecording}
              onCancelVoiceRecording={cancelVoiceRecording}
              onStopAndSendVoiceRecording={stopAndSendVoiceRecording}
            />
          </>
        ) : selectedChat ? (
          <>
            <ChatHeader
              mode="private"
              peer={selectedChat}
              presence={selectedUserPresence}
              isCallActive={Boolean(activeCall)}
              onStartCall={handleStartCall}
              onBack={handleBackToChats}
            />

            <MessageList
              mode="private"
              messages={messages}
              currentUserId={user?.uid ?? ""}
              activeChatId={activeChatId}
              peerName={selectedChat.username}
              otherUserLastReadAt={otherUserLastReadAt}
              onImageClick={setLightboxImageUrl}
            />

            {dashboardError && (
              <div className="absolute bottom-[75px] left-1/2 z-20 -translate-x-1/2 rounded-lg bg-red-100 px-4 py-2 text-sm text-red-700 shadow">
                {dashboardError}
              </div>
            )}

            <MessageComposer
              message={message}
              selectedFile={selectedFile}
              filePreviewUrl={filePreviewUrl}
              isUploading={isUploading}
              uploadProgress={uploadProgress}
              isRecording={isRecording}
              recordingSeconds={recordingSeconds}
              isDisabled={!activeChatId}
              onMessageChange={setMessage}
              onSubmit={handleSendActiveMessage}
              onAttachClick={() => fileInputRef.current?.click()}
              onClearSelectedFile={clearSelectedFile}
              onStartVoiceRecording={startVoiceRecording}
              onCancelVoiceRecording={cancelVoiceRecording}
              onStopAndSendVoiceRecording={stopAndSendVoiceRecording}
            />
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center border-b-[5px] border-[#00a884] bg-[#f8f9fa] dark:bg-[#111b21] px-[30px] py-[30px] text-center max-[640px]:hidden">
            <div className="mb-[25px] grid h-[170px] w-[170px] place-items-center rounded-full border border-[#e8edef] dark:border-[#303d45] bg-[#f0f2f5] dark:bg-[#202c33] text-[#00a884]">
              <WhatsAppLogo size={72} />
            </div>

            <h2 className="m-0 text-[30px] font-light tracking-normal text-[#41525d] dark:text-[#e9edef]">
              WhatsApp Web
            </h2>

            <p className="mt-3 max-w-[420px] text-sm text-[#667781] dark:text-[#aebac1]">
              Send and receive messages without keeping your phone online.
            </p>

            <div className="mt-[58px] flex items-center gap-[6px] text-xs text-[#8696a0] dark:text-[#8696a0]">
              <span className="shrink-0">🔒</span>
              <span>Your personal messages are private</span>
            </div>
          </div>
        )}
      </main>

      {/* ═══ Modals ═══ */}
      <CreateGroupModal
        isOpen={isCreateGroupOpen}
        onClose={() => setIsCreateGroupOpen(false)}
        onCreateGroup={handleCreateGroup}
        users={users}
        currentUserId={user?.uid ?? ""}
      />

      <JoinGroupModal
        isOpen={isJoinGroupOpen}
        onClose={() => setIsJoinGroupOpen(false)}
        onJoinGroup={handleJoinGroup}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip"
        onChange={handleFileChange}
        className="hidden"
      />

      <ImageLightboxModal
        imageUrl={lightboxImageUrl}
        onClose={() => setLightboxImageUrl(null)}
      />

      <MessageInfoModal
        messageInfo={selectedMessageInfo}
        currentGroup={currentGroup}
        currentUserId={user?.uid ?? ""}
        getSenderName={getSenderName}
        onClose={() => setSelectedMessageInfo(null)}
      />

      <VoiceCallModal
        call={activeCall}
        currentUserId={user?.uid ?? ""}
        isMuted={isCallMuted}
        isCameraOff={isCameraOff}
        hasLocalVideo={hasLocalVideo}
        hasRemoteVideo={hasRemoteVideo}
        errorMessage={callError}
        onAccept={handleAcceptCall}
        onReject={handleRejectCall}
        onEnd={handleEndCall}
        onToggleMute={handleToggleCallMute}
        onToggleCamera={handleToggleCamera}
        onAttachLocalVideo={playLocalVideo}
        onAttachRemoteVideo={playRemoteVideo}
      />

      <NotificationToast notification={toast} onDismiss={dismissToast} />
    </div>
  );
}

export default Dashboard;
