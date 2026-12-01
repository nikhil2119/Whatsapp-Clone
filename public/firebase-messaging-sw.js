self.addEventListener("push", (event) => {
  if (!event.data) return;

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { data: { title: "ChatSpace", body: event.data.text() } };
  }

  const title =
    payload.data?.title || payload.notification?.title || "ChatSpace";
  const body =
    payload.data?.body || payload.notification?.body || "New message";
  const url = payload.data?.url || "/dashboard";

  const showIfBackground = async () => {
    const windowClients = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true,
    });

    const hasVisibleClient = windowClients.some(
      (client) => client.visibilityState === "visible"
    );

    // If a tab is already visible, in-app toast handles the notification
    if (hasVisibleClient) return;

    await self.registration.showNotification(title, {
      body,
      icon: "/favicon.svg",
      badge: "/favicon.svg",
      tag: payload.data?.tag || "chatspace_push",
      data: { url },
    });
  };

  event.waitUntil(showIfBackground());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "/dashboard";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if (client.url.includes("/dashboard") && "focus" in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});
