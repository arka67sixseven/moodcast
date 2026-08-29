"use client";

const STORAGE_KEY = "moodcast_device_id";

/**
 * Returns a stable anonymous device id for this browser.
 * Used in-place of accounts — the user's personal climate is
 * namespaced by this id on the server.
 */
export function getDeviceId(): string {
  if (typeof window === "undefined") return "";
  const existing = window.localStorage.getItem(STORAGE_KEY);
  if (existing) return existing;
  const fresh = crypto.randomUUID();
  window.localStorage.setItem(STORAGE_KEY, fresh);
  return fresh;
}