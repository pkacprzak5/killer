import { FormEvent, useState } from "react";
import {
    useMutation,
    useQuery,
    useQueryClient
} from "@tanstack/react-query";

import {
    closeRegistration,
    fetchActiveLeaderboard,
    fetchAdminPlayers,
    fetchAllLeaderboard,
    fetchCurrentTarget,
    fetchGameState,
    fetchRecentEliminations,
    reassignTargets,
    submitElimination
} from "../api/game";
import { Leaderboard } from "../components/Leaderboard";
import { EliminationTicker } from "../components/EliminationTicker";
import { useAuth } from "../context/AuthContext";

export function DashboardPage() {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [code, setCode] = useState("");
    const [feedback, setFeedback] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const { data: gameState } = useQuery({
        queryKey: ["game", "state"],
        queryFn: fetchGameState,
        staleTime: 15 * 1000,
        refetchInterval: 30 * 1000
    });

    const { data: targetData, refetch: refetchTarget } = useQuery({
        queryKey: ["game", "target"],
        queryFn: fetchCurrentTarget,
        enabled: Boolean(user),
        refetchInterval: 20 * 1000
    });

    const { data: activeLeaderboard } = useQuery({
        queryKey: ["leaderboard", "active"],
        queryFn: fetchActiveLeaderboard,
        staleTime: 15 * 1000,
        refetchInterval: 20 * 1000
    });

    const { data: fullLeaderboard } = useQuery({
        queryKey: ["leaderboard", "all"],
        queryFn: fetchAllLeaderboard,
        staleTime: 60 * 1000,
        refetchInterval: 30 * 1000
    });

    const { data: events } = useQuery({
        queryKey: ["leaderboard", "recent"],
        queryFn: fetchRecentEliminations,
        staleTime: 15 * 1000,
        refetchInterval: 20 * 1000
    });

    const eliminateMutation = useMutation({
        mutationFn: submitElimination,
        onSuccess: (data) => {
            setFeedback(data.message);
            setError(null);
            setCode("");
            queryClient.setQueryData(["auth", "me"], data.player);
            queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
            refetchTarget();
        },
        onError: (err: any) => {
            setFeedback(null);
            if (err?.status === 404 || err?.status === 400) {
                setError("This code isn't valid. Double-check the 10 characters and try again.");
                return;
            }
            setError(err.message ?? "Unable to process elimination.");
        }
    });

    const handleEliminate = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!code) {
            return;
        }
        await eliminateMutation.mutateAsync(code);
    };

    const isEliminated = targetData?.status === "eliminated" || user?.eliminated;
    const myTarget =
        targetData && targetData.status === "active" ? targetData.target : null;
    const isWinner = targetData?.status === "victory";

    return (
        <div className="dashboard">
            <section className="dashboard__grid">
                <div className="panel panel--primary">
                    <header className="panel__header">
                        <h2>Welcome, {user?.nickname}</h2>
                        <span className="panel__badge">
                            {isEliminated ? "Eliminated" : "Active agent"}
                        </span>
                    </header>
                    <div className="panel__body">
                        <div className="dashboard__meta">
                            <div>
                                <span className="meta__label">Your code</span>
                                <span className="meta__value">{user?.code}</span>
                            </div>
                            <div>
                                <span className="meta__label">Eliminations</span>
                                <span className="meta__value">{user?.eliminations ?? 0}</span>
                            </div>
                            <div>
                                <span className="meta__label">Status</span>
                                <span className="meta__value">
                                    {isEliminated ? "Out of the game" : "In the hunt"}
                                </span>
                            </div>
                        </div>
                        {isWinner ? (
                            <div className="target-card target-card--victory">
                                <h3>Mission accomplished</h3>
                                <p className="target-card__name">{user?.nickname}</p>
                                <p className="target-card__hint">
                                    {targetData?.message ?? "You outlasted every operative. Enjoy the win!"}
                                </p>
                            </div>
                        ) : myTarget ? (
                            <div className="target-card">
                                <h3>Your current target</h3>
                                <p className="target-card__name">{myTarget.nickname}</p>
                                <p className="target-card__hint">
                                    Secure their code and report here to take the lead.
                                </p>
                            </div>
                        ) : (
                            <div className="target-card target-card--waiting">
                                <h3>No target assigned yet</h3>
                                <p>Stay alert. Once the game rotates, you will receive your next mission.</p>
                            </div>
                        )}
                    </div>
                </div>

                {!isEliminated && (
                    <div className="panel panel--action">
                        <header className="panel__header">
                            <h2>Report an elimination</h2>
                        </header>
                        <div className="panel__body">
                            <form className="elimination-form" onSubmit={handleEliminate}>
                                <label>
                                    Target code
                                    <input
                                        value={code}
                                        onChange={(event) => setCode(event.target.value.toUpperCase())}
                                        maxLength={10}
                                        placeholder="Enter 10-character code"
                                        required
                                        pattern="[A-Z0-9]{10}"
                                    />
                                </label>
                                {feedback && <div className="form__feedback form__feedback--success">{feedback}</div>}
                                {error && <div className="form__feedback form__feedback--error">{error}</div>}
                                <button
                                    type="submit"
                                    className="button button--primary"
                                    disabled={eliminateMutation.isPending}
                                >
                                    {eliminateMutation.isPending ? "Validating..." : "Confirm elimination"}
                                </button>
                            </form>
                        </div>
                    </div>
                )}

                {user?.isAdmin && <AdminPanel />}
            </section>

            <section className="dashboard__grid dashboard__grid--secondary">
                <Leaderboard
                    title="Active Operatives"
                    entries={activeLeaderboard}
                    emptyMessage="No active agents."
                    highlightActive
                />
                <Leaderboard
                    title="All Participants"
                    entries={fullLeaderboard}
                    emptyMessage="No participants yet."
                />
                <EliminationTicker events={events} />
            </section>
        </div>
    );
}

function AdminPanel() {
    const queryClient = useQueryClient();
    const { data: gameState, refetch: refetchState } = useQuery({
        queryKey: ["game", "state"],
        queryFn: fetchGameState
    });

    const { data: players } = useQuery({
        queryKey: ["admin", "players"],
        queryFn: fetchAdminPlayers,
        enabled: Boolean(gameState)
    });

    const closeRegistrationMutation = useMutation({
        mutationFn: closeRegistration,
        onSuccess: () => {
            refetchState();
            queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
        }
    });

    const reassignTargetsMutation = useMutation({
        mutationFn: reassignTargets,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["game", "target"] });
            queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
        }
    });

    return (
        <div className="panel panel--admin">
            <header className="panel__header">
                <h2>Admin control</h2>
                <span className="panel__badge panel__badge--admin">Admin</span>
            </header>
            <div className="panel__body admin">
                <div className="admin__actions">
                    <button
                        className="button button--primary"
                        disabled={Boolean(gameState && !gameState.registrationOpen) || closeRegistrationMutation.isPending}
                        onClick={() => closeRegistrationMutation.mutate()}
                    >
                        {closeRegistrationMutation.isPending
                            ? "Closing..."
                            : gameState?.registrationOpen
                                ? "Close registration"
                                : "Registration closed"}
                    </button>
                    <button
                        className="button button--ghost"
                        disabled={reassignTargetsMutation.isPending}
                        onClick={() => reassignTargetsMutation.mutate()}
                    >
                        {reassignTargetsMutation.isPending ? "Reassigning..." : "Reassign targets"}
                    </button>
                </div>
                <div className="admin__list">
                    <h3>Player overview</h3>
                    <ul>
                        {players?.map((player) => (
                            <li key={player.id} className="admin__player">
                                <div>
                                    <span className="admin__player-name">{player.nickname}</span>
                                    <span className="admin__player-meta">
                                        {player.email} · {player.isAdmin ? "Admin" : "Player"}
                                    </span>
                                </div>
                                <div className="admin__player-target">
                                    Target: {player.currentTarget ? player.currentTarget : "—"}
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}
