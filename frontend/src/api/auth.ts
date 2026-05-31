import { api } from "./client";
import { User } from "../types";

type AuthResponse = {
    user: User;
};

export async function fetchCurrentUser(): Promise<User | null> {
    try {
        const { data } = await api.get<AuthResponse>("/auth/me");
        return data.user;
    } catch (error: any) {
        if (error.status === 401) {
            return null;
        }
        throw error;
    }
}

export async function loginRequest(payload: {
    email: string;
    password: string;
}): Promise<User> {
    const { data } = await api.post<AuthResponse>("/auth/login", payload);
    return data.user;
}

export async function registerRequest(payload: {
    email: string;
    password: string;
    nickname: string;
}): Promise<User> {
    const { data } = await api.post<AuthResponse>("/auth/register", payload);
    return data.user;
}

export async function logoutRequest(): Promise<void> {
    await api.post("/auth/logout");
}
