import { api } from "./client";
export async function fetchGameState() {
    const { data } = await api.get("/game/state");
    return data;
}
export async function fetchCurrentTarget() {
    const { data } = await api.get("/game/target");
    return data;
}
export async function submitElimination(code) {
    const { data } = await api.post("/game/eliminate", { code });
    return data;
}
export async function fetchActiveLeaderboard() {
    const { data } = await api.get("/leaderboard/active");
    return data.players;
}
export async function fetchAllLeaderboard() {
    const { data } = await api.get("/leaderboard/all");
    return data.players;
}
export async function fetchRecentEliminations() {
    const { data } = await api.get("/leaderboard/recent");
    return data.events;
}
export async function closeRegistration() {
    const { data } = await api.post("/admin/close-registration");
    return data;
}
export async function reassignTargets() {
    const { data } = await api.post("/admin/targets/reassign");
    return data;
}
export async function fetchAdminPlayers() {
    const { data } = await api.get("/admin/players");
    return data.players;
}
