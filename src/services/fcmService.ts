import axios from "axios";
import { getMessaging, getToken, isSupported } from "firebase/messaging";
import { ref, remove, set } from "firebase/database";
import { auth, database } from "./firebase";

const FCM_TOKEN_STORAGE_KEY = "chatspace_fcm_token";

function toSafeTokenKey(token: string): string {
  return token.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120);
}

export async function registerFcmToken(userId: string): Promise<string | null> {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("Notification" in window) ||
    Notification.permission !== "granted"
  ) {
    return null;
  }

  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim();
  if (!vapidKey) return null;

  try {
    const supported = await isSupported();
    if (!supported) return null;

    const registration = await navigator.serviceWorker.register(
      "/firebase-messaging-sw.js"
    );

    const messaging = getMessaging(auth.app);
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });

    if (!token) return null;

    const tokenKey = toSafeTokenKey(token);
    await set(ref(database, `fcmTokens/${userId}/${tokenKey}`), token);
    window.localStorage.setItem(FCM_TOKEN_STORAGE_KEY, token);

    return token;
  } catch (error) {
    console.warn("FCM token registration skipped:", error);
    return null;
  }
}

export async function removeFcmToken(userId: string): Promise<void> {
  if (typeof window === "undefined") return;

  const savedToken = window.localStorage.getItem(FCM_TOKEN_STORAGE_KEY);
  if (!savedToken) return;

  try {
    const tokenKey = toSafeTokenKey(savedToken);
    await remove(ref(database, `fcmTokens/${userId}/${tokenKey}`));
    window.localStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
  } catch (error) {
    console.warn("Failed to remove FCM token:", error);
  }
}

type SendPushPayload = {
  receiverIds: string[];
  title: string;
  body: string;
  tag?: string;
};

export async function triggerPushNotification({
  receiverIds,
  title,
  body,
  tag,
}: SendPushPayload): Promise<void> {
  const pushApiUrl = import.meta.env.VITE_PUSH_API_URL?.trim();
  if (!pushApiUrl || receiverIds.length === 0) return;

  try {
    const idToken = await auth.currentUser?.getIdToken();
    if (!idToken) return;

    await axios.post(
      pushApiUrl,
      { receiverIds, title, body, tag },
      {
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
        timeout: 8000,
      }
    );
  } catch (error) {
    // Push failure should never interrupt message sending
    console.warn("Push notification request failed:", error);
  }
}
