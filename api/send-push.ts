import admin from "firebase-admin";

type Req = {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: {
    receiverIds?: unknown;
    title?: unknown;
    body?: unknown;
    tag?: unknown;
  };
};

type Res = {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (data: unknown) => void; end: () => void };
};

function getFirebaseAdmin() {
  if (admin.apps.length > 0) {
    return admin.app();
  }

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const databaseURL = process.env.FIREBASE_DATABASE_URL;

  if (!serviceAccountJson || !databaseURL) {
    throw new Error(
      "Missing FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_DATABASE_URL environment variable."
    );
  }

  const serviceAccount = JSON.parse(serviceAccountJson) as admin.ServiceAccount;

  return admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL,
  });
}

export default async function handler(req: Req, res: Res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const authHeader = req.headers.authorization;
    const token =
      typeof authHeader === "string" && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : "";

    if (!token) {
      res.status(401).json({ error: "Missing authorization token" });
      return;
    }

    const app = getFirebaseAdmin();
    await app.auth().verifyIdToken(token);

    const { receiverIds, title, body, tag } = req.body ?? {};

    if (!Array.isArray(receiverIds) || receiverIds.length === 0) {
      res.status(400).json({ error: "receiverIds array is required" });
      return;
    }

    const db = app.database();
    const tokenEntries: Array<{ uid: string; key: string; token: string }> = [];

    await Promise.all(
      receiverIds.map(async (uid) => {
        if (typeof uid !== "string" || !uid) return;
        const snap = await db.ref(`fcmTokens/${uid}`).get();
        const data = snap.val() as Record<string, string> | null;
        if (!data) return;

        Object.entries(data).forEach(([key, fcmToken]) => {
          if (typeof fcmToken === "string" && fcmToken) {
            tokenEntries.push({ uid, key, token: fcmToken });
          }
        });
      })
    );

    if (tokenEntries.length === 0) {
      res.status(200).json({ sent: 0, message: "No registered FCM tokens" });
      return;
    }

    const response = await app.messaging().sendEachForMulticast({
      tokens: tokenEntries.map((entry) => entry.token),
      data: {
        title: typeof title === "string" ? title : "ChatSpace",
        body: typeof body === "string" ? body : "New message",
        tag: typeof tag === "string" ? tag : "chatspace_push",
        url: "/dashboard",
      },
    });

    // Clean up expired or invalid tokens
    const cleanupPromises: Promise<void>[] = [];
    response.responses.forEach((result, index) => {
      if (!result.success) {
        const errorCode = result.error?.code;
        if (
          errorCode === "messaging/registration-token-not-registered" ||
          errorCode === "messaging/invalid-registration-token"
        ) {
          const entry = tokenEntries[index];
          cleanupPromises.push(
            db.ref(`fcmTokens/${entry.uid}/${entry.key}`).remove()
          );
        }
      }
    });

    await Promise.all(cleanupPromises);

    res.status(200).json({
      sent: response.successCount,
      failed: response.failureCount,
    });
  } catch (error) {
    console.error("Push API error:", error);
    res.status(500).json({ error: "Failed to send push notification" });
  }
}
