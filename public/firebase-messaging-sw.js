importScripts("https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js");

const config = new URLSearchParams(self.location.search);
firebase.initializeApp({
  apiKey: config.get("apiKey"),
  authDomain: config.get("authDomain"),
  projectId: config.get("projectId"),
  messagingSenderId: config.get("messagingSenderId"),
  appId: config.get("appId"),
});

const messaging = firebase.messaging();
messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "eVijay Ads";
  self.registration.showNotification(title, {
    body: payload.notification?.body || "",
    data: { link: payload.data?.link || "/" },
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link = event.notification.data?.link || "/";
  event.waitUntil(self.clients.openWindow(new URL(link, self.location.origin).href));
});
