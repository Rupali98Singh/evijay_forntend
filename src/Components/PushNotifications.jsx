import { useState } from "react";
import { getApps, initializeApp } from "firebase/app";
import { getMessaging, getToken, isSupported } from "firebase/messaging";
import { BellRing, CheckCircle2, Info } from "lucide-react";
import API from "../services/api";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
const firebaseConfigured = Object.values(firebaseConfig).every(Boolean) && Boolean(vapidKey);

function PushNotifications() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const enableNotifications = async () => {
    setSaving(true);
    setMessage("");
    setError("");
    try {
      if (!("serviceWorker" in navigator) || !(await isSupported())) {
        throw new Error("This browser does not support Firebase push notifications.");
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        throw new Error("Notification permission was not granted.");
      }

      const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
      const messaging = getMessaging(app);
      const serviceWorkerConfig = new URLSearchParams(firebaseConfig).toString();
      const registration = await navigator.serviceWorker.register(
        `/firebase-messaging-sw.js?${serviceWorkerConfig}`
      );
      const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration });
      if (!token) throw new Error("Firebase did not return a device token.");
      await API.put("/notifications/device-token", { token });
      setMessage("Push notifications are enabled on this device.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Unable to enable push notifications.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="profile-push-card">
      <div className="profile-push-heading">
        <div className="profile-push-icon"><BellRing size={19} /></div>
        <div>
          <h3>Push Notifications</h3>
          <p>Get campaign and important account alerts on this device.</p>
        </div>
      </div>
      {!firebaseConfigured && (
        <div className="profile-push-notice" role="status">
          <Info size={17} />
          <span>
            Notifications are not configured for this website yet. Ask your administrator to add the Firebase web settings and VAPID key in <code>frontend/.env</code>, then restart the website.
          </span>
        </div>
      )}
      <button
        className="profile-save-btn"
        type="button"
        onClick={enableNotifications}
        disabled={saving || !firebaseConfigured}
      >
        {saving ? "Connecting…" : firebaseConfigured ? "Enable Notifications" : "Setup Required"}
      </button>
      {message && <p className="profile-push-success"><CheckCircle2 size={16} />{message}</p>}
      {error && <p className="profile-error" role="alert">{error}</p>}
    </section>
  );
}

export default PushNotifications;
