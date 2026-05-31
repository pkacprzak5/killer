export type User = {
    id: number;
    email: string;
    nickname: string;
    code: string;
    isAdmin: boolean;
    eliminations: number;
    eliminated: boolean;
    eliminatedBy?: string | null;
    eliminatedAt?: string | null;
    currentTargetId?: number | null;
    currentTarget?: string | null;
};

export type GameState = {
    registrationOpen: boolean;
    closedAt: string | null;
};

export type LeaderboardEntry = {
    nickname: string;
    eliminations: number;
    email?: string;
    eliminated_at?: string | null;
    eliminated_by?: string | null;
    eliminatedBy?: string | null;
    eliminated_at_formatted?: string | null;
    active?: boolean;
};

export type TargetSummary = {
    id: number;
    nickname: string;
};

export type EliminationEvent = {
    attacker: string;
    victim: string;
    occurredAt: string;
};
