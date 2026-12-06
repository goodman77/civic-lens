// single place that knows where the auth token is stored
const TOKEN_KEY = "token"

export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY)

export const setToken = (token: string): void => localStorage.setItem(TOKEN_KEY, token)

export const clearToken = (): void => localStorage.removeItem(TOKEN_KEY)

export const isLoggedIn = (): boolean => getToken() !== null
