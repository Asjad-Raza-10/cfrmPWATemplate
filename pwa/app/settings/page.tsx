"use client";

import { useEffect, useState } from "react";
import { useUser, SignOutButton } from "@clerk/nextjs";

export default function SettingsPage() {
  const { user } = useUser();
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function checkPushSubscription() {
      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        setSubscribed(!!subscription);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    checkPushSubscription();
  }, []);

  const handleSubscribe = async () => {
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setMessage("Notification permission denied");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
      });
      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription),
      });
      setSubscribed(true);
      setMessage("Push notifications enabled");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to subscribe");
    }
  };

  const handleUnsubscribe = async () => {
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await subscription.unsubscribe();
        await fetch("/api/push/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
      }
      setSubscribed(false);
      setMessage("Push notifications disabled");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to unsubscribe");
    }
  };

  return (
    <div>
      <h1>Settings</h1>
      {message && <p>{message}</p>}

      <section style={{ marginBottom: "2rem" }}>
        <h2>Push Notifications</h2>
        {loading ? (
          <p>Checking subscription...</p>
        ) : subscribed ? (
          <div>
            <p>Status: <strong>Active</strong></p>
            <button onClick={handleUnsubscribe}>Unsubscribe</button>
          </div>
        ) : (
          <div>
            <p>Status: <strong>Not subscribed</strong></p>
            <button onClick={handleSubscribe}>Enable Notifications</button>
          </div>
        )}
      </section>

      <section>
        <h2>Profile</h2>
        {user ? (
          <div>
            <p><strong>Name:</strong> {user.fullName || "N/A"}</p>
            <p><strong>Email:</strong> {user.primaryEmailAddress?.emailAddress || "N/A"}</p>
            <SignOutButton>
              <button>Sign Out</button>
            </SignOutButton>
          </div>
        ) : (
          <p>Loading profile...</p>
        )}
      </section>
    </div>
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}