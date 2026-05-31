import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchActiveLeaderboard, fetchAllLeaderboard, fetchGameState, fetchRecentEliminations } from "../api/game";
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
    return (_jsxs("div", { className: "landing", children: [_jsxs("section", { className: "landing__hero", children: [_jsxs("div", { className: "hero__content", children: [_jsxs("h1", { children: ["Justbridge Killer", _jsx("span", { children: "Lockdown is active. Your code is your clearance." })] }), _jsx("p", { children: "A sealed-register elimination game for Justbridge AGH. Sign in, receive your code, track the assigned target, and survive the rotation while the public board records every confirmed hit." }), _jsxs("div", { className: "hero__actions", children: [_jsx(Link, { to: ctaLink, className: "button button--primary", children: ctaLabel }), !user && (_jsx(Link, { to: "/login", className: "button button--ghost", children: "Player login" }))] }), _jsxs("div", { className: "hero__status", children: [_jsx("span", { className: `status-dot ${gameState?.registrationOpen ? "online" : "offline"}` }), gameState?.registrationOpen
                                        ? "Registration is currently open. Join the hunt."
                                        : "Registration closed. Game in progress."] })] }), _jsxs("div", { className: "hero__visual", children: [_jsx("div", { className: "hero__orb hero__orb--one" }), _jsx("div", { className: "hero__orb hero__orb--two" }), _jsx("div", { className: "hero__orb hero__orb--three" }), _jsx("img", { src: "/logo.svg", alt: "Justbridge AGH", className: "hero__logo" })] })] }), _jsxs("section", { className: "landing__content", children: [_jsx(Leaderboard, { title: "Active Operatives", entries: activeLeaderboard, emptyMessage: "No active players yet. Be the first to join.", highlightActive: true }), _jsx(Leaderboard, { title: "Complete Leaderboard", entries: fullLeaderboard, emptyMessage: "The game awaits its first recruit." }), _jsx(EliminationTicker, { events: events })] })] }));
}
