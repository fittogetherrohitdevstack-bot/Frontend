const getApiUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
  ) {
    return `${window.location.origin}/api`;
  }
  return "http://localhost:5000/api";
};

const getSocketUrl = () => {
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL;
  }
  if (
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
  ) {
    return window.location.origin;
  }
  return "http://localhost:5000";
};

export const config = {
  API_URL: getApiUrl(),
  SOCKET_URL: getSocketUrl(),
  APP_NAME: import.meta.env.VITE_APP_NAME || "FitTogether",
  DEFAULT_TIMEZONE: import.meta.env.VITE_DEFAULT_TIMEZONE || "Asia/Kolkata",
};
