import { api } from "./client";
import { EliminationEvent, GameState, LeaderboardEntry, TargetSummary, User } from "../types";

export async function fetchGameState(): Promise<GameState> {
    const { data } = await api.get<GameState>("/game/state");
    return data;
}

export type TargetResponse =
    | {
        status: "active";
        player: User;
        target: TargetSummary;
    }
    | {
        status: "waiting";
        player: User;
        message: string;
    }
    | {
        status: "victory";
        player: User;
        message: string;
    }
    | {
        status: "eliminated";
        player: User;
    };

export async function fetchCurrentTarget(): Promise<TargetResponse> {
    const { data } = await api.get<TargetResponse>("/game/target");
    return data;
}

export async function submitElimination(code: string): Promise<{
    message: string;
    event: EliminationEvent;
    player: User;
    nextTarget?: TargetSummary;
}> {
    const { data } = await api.post("/game/eliminate", { code });
    return data;
}

export async function fetchActiveLeaderboard(): Promise<LeaderboardEntry[]> {
    const { data } = await api.get<{ players: LeaderboardEntry[] }>("/leaderboard/active");
    return data.players;
}

export async function fetchAllLeaderboard(): Promise<LeaderboardEntry[]> {
    const { data } = await api.get<{ players: LeaderboardEntry[] }>("/leaderboard/all");
    return data.players;
}

export async function fetchRecentEliminations(): Promise<EliminationEvent[]> {
    const { data } = await api.get<{ events: EliminationEvent[] }>("/leaderboard/recent");
    return data.events;
}

export async function closeRegistration(): Promise<GameState> {
    const { data } = await api.post<GameState>("/admin/close-registration");
    return data;
}

export async function reassignTargets(): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>("/admin/targets/reassign");
    return data;
}

export async function fetchAdminPlayers(): Promise<User[]> {
    const { data } = await api.get<{ players: User[] }>("/admin/players");
    return data.players;
}
