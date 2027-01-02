const NATIVE_API_ORIGIN = "https://skibase-app.duckdns.org";

export function isNativeApp() {
  return Boolean(globalThis.Capacitor?.isNativePlatform?.());
}

export function apiUrl(path) {
  return isNativeApp() ? new URL(path, NATIVE_API_ORIGIN).toString() : path;
}
