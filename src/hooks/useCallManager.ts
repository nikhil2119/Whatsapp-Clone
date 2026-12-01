import { useCallback, useEffect, useRef, useState } from "react";
import type { UserProfile } from "../services/userService";
import {
  startCall,
  updateCallStatus,
  subscribeToCall,
  subscribeToIncomingCalls,
  type CallSession,
  type CallType,
} from "../services/callService";
import {
  joinCallChannel,
  leaveCallChannel,
  playLocalVideo,
  playRemoteVideo,
  setVoiceMicMuted,
  setVideoCameraOff,
} from "../services/agoraService";
import { triggerPushNotification } from "../services/fcmService";

type UseCallManagerParams = {
  user: {
    uid: string;
    displayName: string | null;
    email: string | null;
    phoneNumber: string | null;
  } | null;
  selectedChat: UserProfile | null;
  onDashboardError: (message: string) => void;
};

export function useCallManager({
  user,
  selectedChat,
  onDashboardError,
}: UseCallManagerParams) {
  const [activeCall, setActiveCall] = useState<CallSession | null>(null);
  const [isCallMuted, setIsCallMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [hasLocalVideo, setHasLocalVideo] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [callError, setCallError] = useState("");
  const joinedChannelRef = useRef<string | null>(null);

  const resetCallMediaState = useCallback(() => {
    joinedChannelRef.current = null;
    setIsCallMuted(false);
    setIsCameraOff(false);
    setHasLocalVideo(false);
    setHasRemoteVideo(false);
  }, []);

  useEffect(() => {
    return () => {
      void leaveCallChannel();
    };
  }, []);

  useEffect(() => {
    if (!user?.uid) return;

    const unsubscribe = subscribeToIncomingCalls(user.uid, (incoming) => {
      if (incoming && !activeCall) {
        setCallError("");
        setActiveCall(incoming);
      }
    });

    return () => unsubscribe();
  }, [user?.uid, activeCall]);

  useEffect(() => {
    if (!activeCall?.id) return;

    let closeTimer: number | null = null;

    const unsubscribe = subscribeToCall(activeCall.id, (updated) => {
      if (!updated) {
        void leaveCallChannel();
        resetCallMediaState();
        setActiveCall(null);
        return;
      }

      setActiveCall(updated);

      if (
        updated.status === "accepted" &&
        joinedChannelRef.current !== updated.channelName
      ) {
        joinedChannelRef.current = updated.channelName;
        const role = updated.callerId === user?.uid ? "caller" : "callee";
        const isVideo = updated.callType === "video";
        joinCallChannel(updated.channelName, role, {
          video: isVideo,
          onLocalVideoChange: setHasLocalVideo,
          onRemoteVideoChange: setHasRemoteVideo,
        }).catch((err) => {
          console.error("Agora join failed:", err);
          setCallError(
            err instanceof Error ? err.message : "Failed to connect call."
          );
        });
      }

      if (updated.status === "rejected" || updated.status === "ended") {
        void leaveCallChannel();
        resetCallMediaState();
        closeTimer = window.setTimeout(() => {
          setActiveCall(null);
          setCallError("");
        }, 1200);
      }
    });

    return () => {
      unsubscribe();
      if (closeTimer !== null) window.clearTimeout(closeTimer);
    };
  }, [activeCall?.id, user?.uid, resetCallMediaState]);

  const handleStartCall = useCallback(
    async (callType: CallType) => {
      if (!user || !selectedChat || activeCall) return;
      setCallError("");
      resetCallMediaState();

      try {
        const callerName =
          user.displayName || user.email || user.phoneNumber || "User";
        const session = await startCall(
          user.uid,
          callerName,
          selectedChat.uid,
          selectedChat.username,
          callType
        );
        setActiveCall(session);

        const callLabel = callType === "video" ? "video call" : "voice call";
        void triggerPushNotification({
          receiverIds: [selectedChat.uid],
          title: `Incoming ${callLabel}`,
          body: `${callerName} is calling you`,
          tag: `call_${session.id}`,
        });
      } catch (error) {
        console.error("Error starting call:", error);
        onDashboardError(`Failed to start ${callType} call.`);
      }
    },
    [user, selectedChat, activeCall, resetCallMediaState, onDashboardError]
  );

  const handleAcceptCall = useCallback(async () => {
    if (!activeCall) return;
    setCallError("");
    try {
      await updateCallStatus(activeCall.id, "accepted");
    } catch (error) {
      console.error("Error accepting call:", error);
      setCallError("Failed to accept call.");
    }
  }, [activeCall]);

  const handleRejectCall = useCallback(async () => {
    if (!activeCall) return;
    try {
      await updateCallStatus(activeCall.id, "rejected");
    } catch (error) {
      console.error("Error rejecting call:", error);
    }
  }, [activeCall]);

  const handleEndCall = useCallback(async () => {
    if (!activeCall) return;
    try {
      await updateCallStatus(activeCall.id, "ended");
    } catch (error) {
      console.error("Error ending call:", error);
    } finally {
      await leaveCallChannel();
      resetCallMediaState();
    }
  }, [activeCall, resetCallMediaState]);

  const handleToggleCallMute = useCallback(async () => {
    const nextMuted = !isCallMuted;
    setIsCallMuted(nextMuted);
    await setVoiceMicMuted(nextMuted);
  }, [isCallMuted]);

  const handleToggleCamera = useCallback(async () => {
    const nextCameraOff = !isCameraOff;
    setIsCameraOff(nextCameraOff);
    await setVideoCameraOff(nextCameraOff);
  }, [isCameraOff]);

  return {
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
  };
}
