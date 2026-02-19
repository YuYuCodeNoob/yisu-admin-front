const TOKEN_KEY = "authToken";
const ROLE_KEY = "userRole";
const DISPLAY_NAME_KEY = "displayName";

export function setAuth(token: string, role: string, displayName?: string) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(ROLE_KEY, role);
  if (displayName) localStorage.setItem(DISPLAY_NAME_KEY, displayName);
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
  localStorage.removeItem(DISPLAY_NAME_KEY);
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function getRole() {
  return localStorage.getItem(ROLE_KEY);
}
export function getDisplayName() {
  return localStorage.getItem(DISPLAY_NAME_KEY);
}
