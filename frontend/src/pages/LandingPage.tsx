import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import {
    fetchActiveLeaderboard,
    fetchAllLeaderboard,
    fetchGameState,
    fetchRecentEliminations
} from "../api/game";
import { Leaderboard } from "../components/Leaderboard";
import { EliminationTicker } from "../components/EliminationTicker";
import { useAuth } from "../context/AuthContext";

export function LandingPage() {
    const { user } = useAuth();

    const { data: gameState } = useQuery({
        queryKey: ["game", "state"],
        queryFn: fetchGameState,
        staleTime: 15 * 1000,
        refetchInterval: 30 * 1000
    });

    const { data: activeLeaderboard } = useQuery({
        queryKey: ["leaderboard", "active"],
        queryFn: fetchActiveLeaderboard,
        staleTime: 15 * 1000,
        refetchInterval: 15 * 1000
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
        refetchInterval: 15 * 1000
    });

    const ctaLabel = useMemo(() => {
        if (user) {
            return "Go to dashboard";
        }
        if (gameState?.registrationOpen) {
            return "Register now";
        }
        return "Check standings";
    }, [user, gameState]);

    const ctaLink = user
        ? "/dashboard"
        : gameState?.registrationOpen
            ? "/register"
            : "/login";

    return (
        <div className="landing">
            <section className="landing__hero">
                <div className="hero__content">
                    <h1>
                        Justbridge Killer
                        <span>Lockdown is active. Your code is your clearance.</span>
                    </h1>
                    <p>
                        A sealed-register elimination game for Justbridge AGH. Sign in,
                        receive your code, track the assigned target, and survive the
                        rotation while the public board records every confirmed hit.
                    </p>
                    <div className="hero__actions">
                        <Link to={ctaLink} className="button button--primary">
                            {ctaLabel}
                        </Link>
                        {!user && (
                            <Link to="/login" className="button button--ghost">
                                Player login
                            </Link>
                        )}
                    </div>
                    <div className="hero__status">
                        <span className={`status-dot ${gameState?.registrationOpen ? "online" : "offline"}`} />
                        {gameState?.registrationOpen
                            ? "Registration is currently open. Join the hunt."
                            : "Registration closed. Game in progress."}
                    </div>
                </div>
                <div className="hero__visual">
                    <div className="hero__orb hero__orb--one" />
                    <div className="hero__orb hero__orb--two" />
                    <div className="hero__orb hero__orb--three" />
                    <img src="/logo.svg" alt="Justbridge AGH" className="hero__logo" />
                </div>
            </section>

            <section className="landing__content">
                <Leaderboard
                    title="Active Operatives"
                    entries={activeLeaderboard}
                    emptyMessage="No active players yet. Be the first to join."
                    highlightActive
                />
                <Leaderboard
                    title="Complete Leaderboard"
                    entries={fullLeaderboard}
                    emptyMessage="The game awaits its first recruit."
                />
                <EliminationTicker events={events} />
            </section>
        </div>
    );
}
