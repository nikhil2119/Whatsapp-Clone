import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from "lucide-react";
import type { CallSession } from "../services/callService";

type VoiceCallModalProps = {
  call: CallSession | null;
  currentUserId: string;
  isMuted: boolean;
  isCameraOff?: boolean;
  hasLocalVideo?: boolean;
  hasRemoteVideo?: boolean;
  errorMessage?: string;
  onAccept: () => void;
  onReject: () => void;
  onEnd: () => void;
  onToggleMute: () => void;
  onToggleCamera?: () => void;
  onAttachLocalVideo?: (container: HTMLElement | null) => void;
  onAttachRemoteVideo?: (container: HTMLElement | null) => void;
};

function formatDuration(seconds: number): string {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export function VoiceCallModal({
  call,
  currentUserId,
  isMuted,
  isCameraOff = false,
  hasLocalVideo = false,
  hasRemoteVideo = false,
  errorMessage,
  onAccept,
  onReject,
  onEnd,
  onToggleMute,
  onToggleCamera,
  onAttachLocalVideo,
  onAttachRemoteVideo,
}: VoiceCallModalProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const localVideoRef = useRef<HTMLDivElement | null>(null);
  const remoteVideoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!call || call.status !== "accepted") {
      setElapsedSeconds(0);
      return;
    }

    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [call?.id, call?.status]);

  const isVideoCall = call?.callType === "video";

  useEffect(() => {
    if (!isVideoCall || call?.status !== "accepted" || !hasLocalVideo || isCameraOff) {
      return;
    }
    onAttachLocalVideo?.(localVideoRef.current);
  }, [isVideoCall, call?.status, hasLocalVideo, isCameraOff, onAttachLocalVideo]);

  useEffect(() => {
    if (!isVideoCall || call?.status !== "accepted" || !hasRemoteVideo) {
      return;
    }
    onAttachRemoteVideo?.(remoteVideoRef.current);
  }, [isVideoCall, call?.status, hasRemoteVideo, onAttachRemoteVideo]);

  if (!call) return null;

  const isIncoming = call.calleeId === currentUserId;
  const peerName = isIncoming ? call.callerName : call.calleeName;

  const statusText =
    errorMessage ||
    (call.status === "ringing"
      ? isIncoming
        ? isVideoCall
          ? "Incoming video call..."
          : "Incoming voice call..."
        : isVideoCall
          ? "Video calling..."
          : "Calling..."
      : call.status === "accepted"
        ? formatDuration(elapsedSeconds)
        : call.status === "rejected"
          ? "Call declined"
          : "Call ended");

  const showVideoStage = isVideoCall && call.status === "accepted";

  if (showVideoStage) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-xs sm:p-6">
        <div className="relative flex h-[78vh] max-h-[640px] w-full max-w-3xl flex-col justify-between overflow-hidden rounded-2xl border border-[#303d45] bg-[#0b141a] text-white shadow-2xl">
          {/* Remote Video */}
          <div
            ref={remoteVideoRef}
            className="absolute inset-0 h-full w-full bg-[#0b141a]"
          />

          {/* Fallback Avatar when remote video is off or connecting */}
          {!hasRemoteVideo && (
            <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
              <div className="mb-3 grid h-24 w-24 place-items-center rounded-full bg-[#00a884]/20 text-4xl font-semibold text-[#00a884]">
                {peerName.charAt(0).toUpperCase() || "U"}
              </div>
              <p className="m-0 text-sm text-[#aebac1]">
                Waiting for {peerName}&apos;s video...
              </p>
            </div>
          )}

          {/* Top Bar */}
          <div className="relative z-20 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-5 py-4">
            <div>
              <h3 className="m-0 text-lg font-semibold text-[#e9edef]">
                {peerName}
              </h3>
              <p
                className={`m-0 mt-0.5 text-xs ${
                  errorMessage ? "text-red-400" : "text-[#d1d7db]"
                }`}
              >
                {statusText}
              </p>
            </div>
          </div>

          {/* Local PiP Preview */}
          <div className="relative z-20 flex items-end justify-end px-4 pb-2">
            <div className="relative h-36 w-24 overflow-hidden rounded-xl border border-white/20 bg-[#1f2c34] shadow-xl sm:h-44 sm:w-32">
              <div
                ref={localVideoRef}
                className={hasLocalVideo && !isCameraOff ? "h-full w-full" : "hidden"}
              />
              {(!hasLocalVideo || isCameraOff) && (
                <div className="grid h-full w-full place-items-center text-center text-xs text-[#aebac1]">
                  <div className="flex flex-col items-center gap-1">
                    <VideoOff size={18} />
                    <span>{isCameraOff ? "Camera off" : "No camera"}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Controls */}
          <div className="relative z-20 flex items-center justify-center gap-5 bg-gradient-to-t from-black/80 to-transparent px-6 py-5">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
              title={isMuted ? "Unmute" : "Mute"}
              className={`grid h-12 w-12 cursor-pointer place-items-center rounded-full border-0 transition ${
                isMuted
                  ? "bg-white text-[#111b21]"
                  : "bg-[#2a3942] text-white hover:bg-[#374650]"
              }`}
            >
              {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
            </button>

            {onToggleCamera && (
              <button
                type="button"
                onClick={onToggleCamera}
                aria-label={isCameraOff ? "Turn camera on" : "Turn camera off"}
                title={isCameraOff ? "Turn camera on" : "Turn camera off"}
                className={`grid h-12 w-12 cursor-pointer place-items-center rounded-full border-0 transition ${
                  isCameraOff
                    ? "bg-white text-[#111b21]"
                    : "bg-[#2a3942] text-white hover:bg-[#374650]"
                }`}
              >
                {isCameraOff ? <VideoOff size={20} /> : <Video size={20} />}
              </button>
            )}

            <button
              type="button"
              onClick={onEnd}
              aria-label="End call"
              title="End call"
              className="grid h-14 w-14 cursor-pointer place-items-center rounded-full border-0 bg-red-500 text-white shadow-lg transition hover:bg-red-600"
            >
              <PhoneOff size={24} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="flex w-full max-w-xs flex-col items-center rounded-2xl bg-[#111b21] px-6 py-8 text-center text-white shadow-2xl border border-[#303d45]">
        {/* Peer Avatar */}
        <div
          className={`mb-4 grid h-20 w-20 place-items-center rounded-full bg-[#00a884]/20 text-3xl font-semibold text-[#00a884] ${
            call.status === "ringing" ? "animate-pulse ring-4 ring-[#00a884]/30" : ""
          }`}
        >
          {peerName.charAt(0).toUpperCase() || "U"}
        </div>

        <h3 className="m-0 text-xl font-semibold text-[#e9edef]">
          {peerName}
        </h3>

        <p
          className={`mt-1.5 text-sm ${
            errorMessage ? "text-red-400" : "text-[#aebac1]"
          }`}
        >
          {statusText}
        </p>

        {/* Controls */}
        <div className="mt-8 flex items-center justify-center gap-6">
          {isIncoming && call.status === "ringing" ? (
            <>
              <button
                type="button"
                onClick={onReject}
                aria-label="Decline call"
                title="Decline"
                className="grid h-14 w-14 cursor-pointer place-items-center rounded-full border-0 bg-red-500 text-white shadow-lg transition hover:bg-red-600"
              >
                <PhoneOff size={24} />
              </button>

              <button
                type="button"
                onClick={onAccept}
                aria-label="Accept call"
                title="Accept"
                className="grid h-14 w-14 cursor-pointer place-items-center rounded-full border-0 bg-[#00a884] text-white shadow-lg transition hover:bg-[#008f72]"
              >
                {isVideoCall ? <Video size={24} /> : <Phone size={24} />}
              </button>
            </>
          ) : (
            <>
              {call.status === "accepted" && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
                  title={isMuted ? "Unmute" : "Mute"}
                  className={`grid h-12 w-12 cursor-pointer place-items-center rounded-full border-0 transition ${
                    isMuted
                      ? "bg-white text-[#111b21]"
                      : "bg-[#2a3942] text-white hover:bg-[#374650]"
                  }`}
                >
                  {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
                </button>
              )}

              <button
                type="button"
                onClick={onEnd}
                aria-label="End call"
                title="End call"
                className="grid h-14 w-14 cursor-pointer place-items-center rounded-full border-0 bg-red-500 text-white shadow-lg transition hover:bg-red-600"
              >
                <PhoneOff size={24} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
