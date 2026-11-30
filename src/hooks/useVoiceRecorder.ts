import { useCallback, useEffect, useRef, useState } from "react";
import { uploadChatMedia, type MediaAttachment } from "../services/storageService";
import { sendMessage } from "../services/chatService";
import { sendGroupMessage } from "../services/groupChatService";

type UseVoiceRecorderParams = {
  userId?: string;
  activeChatId: string | null;
  selectedGroupId: string | null;
  isUploading: boolean;
  onBeforeStart: () => void;
  onUploadStateChange: (uploading: boolean, progress: number | null) => void;
  onError: (message: string) => void;
};

export function useVoiceRecorder({
  userId,
  activeChatId,
  selectedGroupId,
  isUploading,
  onBeforeStart,
  onUploadStateChange,
  onError,
}: UseVoiceRecorderParams) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const recordingTimerRef = useRef<number | null>(null);
  const cancelRecordingFlagRef = useRef(false);

  const cleanupRecordingResources = useCallback(() => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (recordingStreamRef.current) {
      recordingStreamRef.current.getTracks().forEach((track) => track.stop());
      recordingStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];
    setIsRecording(false);
    setRecordingSeconds(0);
  }, []);

  const cancelVoiceRecording = useCallback(() => {
    cancelRecordingFlagRef.current = true;
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    } else {
      cleanupRecordingResources();
    }
  }, [cleanupRecordingResources]);

  const stopAndSendVoiceRecording = useCallback(() => {
    cancelRecordingFlagRef.current = false;
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
  }, []);

  const startVoiceRecording = useCallback(async () => {
    if (!userId || isRecording || isUploading) return;
    if (!activeChatId && !selectedGroupId) return;

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      onError("Voice recording is not supported in this browser.");
      return;
    }

    onError("");
    onBeforeStart();

    const targetGroupId = selectedGroupId;
    const targetPrivateChatId = activeChatId;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream;
      audioChunksRef.current = [];
      cancelRecordingFlagRef.current = false;

      const preferredTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
      ];
      const mimeType =
        preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) || "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const shouldCancel = cancelRecordingFlagRef.current;
        const chunks = [...audioChunksRef.current];
        const recordedMimeType = recorder.mimeType || "audio/webm";

        cleanupRecordingResources();

        if (shouldCancel || chunks.length === 0) return;

        const ext = recordedMimeType.includes("mp4") ? "mp4" : "webm";
        const audioBlob = new Blob(chunks, { type: recordedMimeType });
        const voiceFile = new File(
          [audioBlob],
          `voice_note_${Date.now()}.${ext}`,
          { type: recordedMimeType }
        );

        const uploadTargetId = targetGroupId || targetPrivateChatId;
        if (!uploadTargetId) return;

        try {
          onUploadStateChange(true, 0);
          const media: MediaAttachment = await uploadChatMedia(
            uploadTargetId,
            voiceFile,
            (progress) => onUploadStateChange(true, progress)
          );

          if (targetGroupId) {
            await sendGroupMessage(targetGroupId, userId, "", false, media);
          } else if (targetPrivateChatId) {
            await sendMessage(targetPrivateChatId, userId, "", media);
          }
        } catch (error) {
          console.error("Error sending voice note:", error);
          onError(
            error instanceof Error
              ? error.message
              : "Failed to send voice note."
          );
        } finally {
          onUploadStateChange(false, null);
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);

      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      console.error("Microphone access error:", error);
      cleanupRecordingResources();
      onError("Microphone permission denied or unavailable.");
    }
  }, [
    userId,
    isRecording,
    isUploading,
    activeChatId,
    selectedGroupId,
    onBeforeStart,
    onUploadStateChange,
    onError,
    cleanupRecordingResources,
  ]);

  useEffect(() => {
    return () => {
      cancelVoiceRecording();
    };
  }, [cancelVoiceRecording]);

  return {
    isRecording,
    recordingSeconds,
    startVoiceRecording,
    stopAndSendVoiceRecording,
    cancelVoiceRecording,
  };
}
