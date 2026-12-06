import { get, patch, post, put } from "./client";
import { clearToken, setToken } from "./token";
import { type LoginResponse, type MessageResponse, type MeResponse, type RegisterResponse } from "../types/models";

export const login = async (email: string, password: string): Promise<LoginResponse> => {
  const response = await post<LoginResponse>("/auth/login", { email, password });
    setToken(response.token);
    return response;
};

export const register = async (firstName: string, lastName: string, email: string, password: string): Promise<RegisterResponse> => {
    const response = await post<RegisterResponse>("/auth/register", { first_name: firstName, last_name: lastName, email, password });
    setToken(response.token);
    return response;
};

// The signed-in user's own profile (name and email)
export const getMe = async (): Promise<MeResponse> => {
    return get<MeResponse>("/auth/me");
};

// Changes the signed-in user's first and last name. Nothing else about the account can be changed here.
export const updateProfile = async (firstName: string, lastName: string): Promise<MeResponse> => {
    return patch<MeResponse>("/auth/me", { first_name: firstName, last_name: lastName });
};

// Changes the password of the signed-in user. The server answers a wrong current password with 403.
export const changePassword = async (currentPassword: string, newPassword: string): Promise<MessageResponse> => {
    return put<MessageResponse>("/auth/resetpassword", { currentPassword, newPassword });
};

export const logout = (): void => {
    clearToken();
};
