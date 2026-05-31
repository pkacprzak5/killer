import { api } from "./client";
export async function fetchCurrentUser() {
    try {
        const { data } = await api.get("/auth/me");
        return data.user;
    }
    catch (error) {
        if (error.status === 401) {
            return null;
        }
        throw error;
    }
}
export async function loginRequest(payload) {
    const { data } = await api.post("/auth/login", payload);
    return data.user;
}
export async function registerRequest(payload) {
    const { data } = await api.post("/auth/register", payload);
    return data.user;
}
export async function logoutRequest() {
    await api.post("/auth/logout");
}
