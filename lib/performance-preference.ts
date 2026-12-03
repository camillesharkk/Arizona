export const PERFORMANCE_PREFERENCE_KEY = "np_performance_analytics";
export const PERFORMANCE_PREFERENCE_CHANGED = "np:performance-preference-changed";

export function readPerformancePreference() {
  try {
    const value = window.localStorage.getItem(PERFORMANCE_PREFERENCE_KEY);
    return value === "allow" || value === "decline" ? value : null;
  } catch {
    return null;
  }
}

export function savePerformancePreference(value: "allow" | "decline") {
  try {
    window.localStorage.setItem(PERFORMANCE_PREFERENCE_KEY, value);
    window.dispatchEvent(new Event(PERFORMANCE_PREFERENCE_CHANGED));
    return true;
  } catch {
    return false;
  }
}
