// src/utils/haptics.js
// Safe haptic-style feedback helper respecting user's Settings preference.

const HAPTICS_KEY = "minddo.hapticsEnabled";

export function isHapticsEnabled() {
  try {
    const saved = localStorage.getItem(HAPTICS_KEY);
    return saved === null ? true : JSON.parse(saved) !== false;
  } catch {
    return true;
  }
}

export function triggerHaptic(pattern = [14, 24, 14]) {
  if (!isHapticsEnabled()) return false;
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
      return true;
    }
  } catch {
    // Vibration API blocked or unsupported
  }
  return false;
}
