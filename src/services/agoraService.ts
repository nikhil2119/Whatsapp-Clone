import AgoraRTC, {
  type IAgoraRTCClient,
  type IAgoraRTCRemoteUser,
  type ICameraVideoTrack,
  type IMicrophoneAudioTrack,
  type IRemoteVideoTrack,
} from "agora-rtc-sdk-ng";

let client: IAgoraRTCClient | null = null;
let localAudioTrack: IMicrophoneAudioTrack | null = null;
let localVideoTrack: ICameraVideoTrack | null = null;
let remoteVideoTrack: IRemoteVideoTrack | null = null;
let activeSessionId = 0;

export type JoinCallOptions = {
  video?: boolean;
  onRemoteUserChange?: (hasRemoteAudio: boolean) => void;
  onRemoteVideoChange?: (hasRemoteVideo: boolean) => void;
  onLocalVideoChange?: (hasLocalVideo: boolean) => void;
};

function closeLocalTrack(
  track: IMicrophoneAudioTrack | ICameraVideoTrack | null
): void {
  if (!track) return;
  try {
    track.stop();
    track.close();
  } catch {
    // Ignore cleanup errors
  }
}

export async function joinCallChannel(
  channelName: string,
  role: "caller" | "callee",
  options: JoinCallOptions = {}
): Promise<void> {
  const {
    video = false,
    onRemoteUserChange,
    onRemoteVideoChange,
    onLocalVideoChange,
  } = options;

  const appId = import.meta.env.VITE_AGORA_APP_ID?.trim();
  const callerToken = import.meta.env.VITE_AGORA_TEMP_TOKEN_1?.trim();
  const calleeToken = import.meta.env.VITE_AGORA_TEMP_TOKEN_2?.trim();
  const fallbackToken = import.meta.env.VITE_AGORA_TEMP_TOKEN?.trim() || null;

  const token =
    role === "caller"
      ? callerToken || fallbackToken
      : calleeToken || fallbackToken;
  const uid =
    role === "caller" && callerToken
      ? 1001
      : role === "callee" && calleeToken
        ? 1002
        : null;

  if (!appId) {
    throw new Error(
      "Agora App ID is missing. Add VITE_AGORA_APP_ID to your .env file."
    );
  }

  await leaveCallChannel();
  const sessionId = ++activeSessionId;

  const rtcClient = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
  client = rtcClient;

  rtcClient.on(
    "user-published",
    async (user: IAgoraRTCRemoteUser, mediaType: "audio" | "video") => {
      await rtcClient.subscribe(user, mediaType);
      if (sessionId !== activeSessionId) return;
      if (mediaType === "audio") {
        user.audioTrack?.play();
        onRemoteUserChange?.(true);
      } else if (mediaType === "video") {
        remoteVideoTrack = user.videoTrack ?? null;
        onRemoteVideoChange?.(Boolean(user.videoTrack));
      }
    }
  );

  rtcClient.on("user-unpublished", (_user, mediaType) => {
    if (mediaType === "audio") {
      onRemoteUserChange?.(false);
    } else if (mediaType === "video") {
      remoteVideoTrack = null;
      onRemoteVideoChange?.(false);
    }
  });

  rtcClient.on("user-left", () => {
    remoteVideoTrack = null;
    onRemoteUserChange?.(false);
    onRemoteVideoChange?.(false);
  });

  await rtcClient.join(appId, channelName, token, uid);
  if (sessionId !== activeSessionId) return;

  const tracksToPublish: Array<IMicrophoneAudioTrack | ICameraVideoTrack> = [];

  try {
    const micTrack = await AgoraRTC.createMicrophoneAudioTrack();
    if (sessionId !== activeSessionId) {
      closeLocalTrack(micTrack);
      return;
    }
    localAudioTrack = micTrack;
    tracksToPublish.push(micTrack);
  } catch (micErr) {
    console.warn("Microphone unavailable (listen-only mode):", micErr);
  }

  if (video) {
    try {
      const camTrack = await AgoraRTC.createCameraVideoTrack();
      if (sessionId !== activeSessionId) {
        closeLocalTrack(camTrack);
        return;
      }
      localVideoTrack = camTrack;
      tracksToPublish.push(camTrack);
      onLocalVideoChange?.(true);
    } catch (camErr) {
      console.warn("Camera unavailable (audio-only fallback):", camErr);
      onLocalVideoChange?.(false);
    }
  }

  if (tracksToPublish.length > 0 && sessionId === activeSessionId) {
    await rtcClient.publish(tracksToPublish);
  }
}

export async function joinVoiceChannel(
  channelName: string,
  role: "caller" | "callee",
  onRemoteUserChange?: (hasRemoteAudio: boolean) => void
): Promise<void> {
  await joinCallChannel(channelName, role, {
    video: false,
    onRemoteUserChange,
  });
}

export function playLocalVideo(container: HTMLElement | null): void {
  if (localVideoTrack && container) {
    localVideoTrack.play(container);
  }
}

export function playRemoteVideo(container: HTMLElement | null): void {
  if (remoteVideoTrack && container) {
    remoteVideoTrack.play(container);
  }
}

export async function setVoiceMicMuted(muted: boolean): Promise<void> {
  if (localAudioTrack) {
    await localAudioTrack.setMuted(muted);
  }
}

export async function setVideoCameraOff(cameraOff: boolean): Promise<void> {
  if (localVideoTrack) {
    await localVideoTrack.setEnabled(!cameraOff);
  }
}

export async function leaveCallChannel(): Promise<void> {
  activeSessionId++;
  closeLocalTrack(localAudioTrack);
  localAudioTrack = null;

  closeLocalTrack(localVideoTrack);
  localVideoTrack = null;

  remoteVideoTrack = null;

  if (client) {
    try {
      client.removeAllListeners();
      await client.leave();
    } catch {
      // Ignore leave errors
    }
    client = null;
  }
}

export const leaveVoiceChannel = leaveCallChannel;
