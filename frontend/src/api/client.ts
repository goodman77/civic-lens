// shared helper for making API calls
// usng fetch and json

import { clearToken, getToken } from "./token";

const BASE_URL = import.meta.env.VITE_API_URL;

// These routes answer a wrong password with 403, which must not log the user out
const PASSWORD_CHECK_URLS = ["/auth/login", "/auth/register", "/auth/resetpassword"];

// The backend answers 403 "Forbidden" when the token is missing, expired, or belongs to a deleted user.
// Other 403s are plain refusals (for example "Only staff can do this") and must not log anyone out.
const SESSION_REJECTED_MESSAGE = "Forbidden";

export const apiClient = async <T>(url: string, options: RequestInit): Promise<T> => {
  try {
    const token = getToken()
    const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
    }
    const response = await fetch(`${BASE_URL}${url}`, { ...options, headers });
    if (!response.ok) {
        const errorBody = await response.json().catch(() => null)
        // An expired or invalid token gets a 403 "Forbidden" from the backend.
        // Log out and send the user to login. The routes that check a password are skipped
        // because a wrong password also returns 403 there. (/auth/me is not skipped.)
        if (
          token &&
          response.status === 403 &&
          errorBody?.message === SESSION_REJECTED_MESSAGE &&
          !PASSWORD_CHECK_URLS.includes(url)
        ) {
          clearToken()
          window.location.assign("/login")
        }
        throw new Error(errorBody?.message ?? `HTTP error! status: ${response.status}`)
    }
    return response.json();
  } catch (error) {
    console.error("Error making API call:", error);
    throw error;
  }
};

export const get = async <T>(url: string): Promise<T> => {
  // shorthand for apiClient(url, { method: 'GET' })
  return apiClient(url, { method: "GET" }); // just pass the url and the method
};

export const post = async <T>(url: string, data: any): Promise<T> => {
  // shorthand for apiClient(url, { method: 'POST', body: JSON.stringify(data) })
  return apiClient(url, { method: "POST", body: JSON.stringify(data) }); // just pass the url, the method, and the data
};

export const put = async <T>(url: string, data: any): Promise<T> => {
  // shorthand for apiClient(url, { method: 'PUT', body: JSON.stringify(data) })
  return apiClient(url, { method: "PUT", body: JSON.stringify(data) }); // just pass the url, the method, and the data
};

export const patch = async <T>(url: string, data: any): Promise<T> => {
  return apiClient(url, { method: "PATCH", body: JSON.stringify(data) });
};

export const del = async <T>(url: string): Promise<T> => {
  return apiClient(url, { method: "DELETE" });
};

// For files such as report photos. An <img src> cannot send the Authorization header, so the file is fetched
// here with the token and shown from a temporary object URL.
export const getBlob = async (url: string): Promise<Blob> => {
  const token = getToken()
  const response = await fetch(`${BASE_URL}${url}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: "no-store",
  });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => null)
    throw new Error(errorBody?.message ?? `HTTP error! status: ${response.status}`)
  }
  return response.blob();
};
