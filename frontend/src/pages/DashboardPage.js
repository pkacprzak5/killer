import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { closeRegistration, fetchActiveLeaderboard, fetchAdminPlayers, fetchAllLeaderboard, fetchCurrentTarget, fetchGameState, fetchRecentEliminations, reassignTargets, submitElimination } from "../api/game";
import { Leaderboard } from "../components/Leaderboard";
import { EliminationTicker } from "../components/EliminationTicker";
import { useAuth } from "../context/AuthContext";
export function DashboardPage() {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [code, setCode] = useState("");
    const [feedback, setFeedback] = useState(null);
    const [error, setError] = useState(null);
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
        onError: (err) => {
            setFeedback(null);
            if (err?.status === 404 || err?.status === 400) {
                setError("This code isn't valid. Double-check the 10 characters and try again.");
                return;
            }
            setError(err.message ?? "Unable to process elimination.");
        }
    });
    const handleEliminate = async (event) => {
        event.preventDefault();
        if (!code) {
            return;
        }
        await eliminateMutation.mutateAsync(code);
    };
    const isEliminated = targetData?.status === "eliminated" || user?.eliminated;
    const myTarget = targetData && targetData.status === "active" ? targetData.target : null;
    const isWinner = targetData?.status === "victory";
    return (_jsxs("div", { className: "dashboard", children: [_jsxs("section", { className: "dashboard__grid", children: [_jsxs("div", { className: "panel panel--primary", children: [_jsxs("header", { className: "panel__header", children: [_jsxs("h2", { children: ["Welcome, ", user?.nickname] }), _jsx("span", { className: "panel__badge", children: isEliminated ? "Eliminated" : "Active agent" })] }), _jsxs("div", { className: "panel__body", children: [_jsxs("div", { className: "dashboard__meta", children: [_jsxs("div", { children: [_jsx("span", { className: "meta__label", children: "Your code" }), _jsx("span", { className: "meta__value", children: user?.code })] }), _jsxs("div", { children: [_jsx("span", { className: "meta__label", children: "Eliminations" }), _jsx("span", { className: "meta__value", children: user?.eliminations ?? 0 })] }), _jsxs("div", { children: [_jsx("span", { className: "meta__label", children: "Status" }), _jsx("span", { className: "meta__value", children: isEliminated ? "Out of the game" : "In the hunt" })] })] }), isWinner ? (_jsxs("div", { className: "target-card target-card--victory", children: [_jsx("h3", { children: "Mission accomplished" }), _jsx("p", { className: "target-card__name", children: user?.nickname }), _jsx("p", { className: "target-card__hint", children: targetData?.message ?? "You outlasted every operative. Enjoy the win!" })] })) : myTarget ? (_jsxs("div", { className: "target-card", children: [_jsx("h3", { children: "Your current target" }), _jsx("p", { className: "target-card__name", children: myTarget.nickname }), _jsx("p", { className: "target-card__hint", children: "Secure their code and report here to take the lead." })] })) : (_jsxs("div", { className: "target-card target-card--waiting", children: [_jsx("h3", { children: "No target assigned yet" }), _jsx("p", { children: "Stay alert. Once the game rotates, you will receive your next mission." })] }))] })] }), !isEliminated && (_jsxs("div", { className: "panel panel--action", children: [_jsx("header", { className: "panel__header", children: _jsx("h2", { children: "Report an elimination" }) }), _jsx("div", { className: "panel__body", children: _jsxs("form", { className: "elimination-form", onSubmit: handleEliminate, children: [_jsxs("label", { children: ["Target code", _jsx("input", { value: code, onChange: (event) => setCode(event.target.value.toUpperCase()), maxLength: 10, placeholder: "Enter 10-character code", required: true, pattern: "[A-Z0-9]{10}" })] }), feedback && _jsx("div", { className: "form__feedback form__feedback--success", children: feedback }), error && _jsx("div", { className: "form__feedback form__feedback--error", children: error }), _jsx("button", { type: "submit", className: "button button--primary", disabled: eliminateMutation.isPending, children: eliminateMutation.isPending ? "Validating..." : "Confirm elimination" })] }) })] })), user?.isAdmin && _jsx(AdminPanel, {})] }), _jsxs("section", { className: "dashboard__grid dashboard__grid--secondary", children: [_jsx(Leaderboard, { title: "Active Operatives", entries: activeLeaderboard, emptyMessage: "No active agents.", highlightActive: true }), _jsx(Leaderboard, { title: "All Participants", entries: fullLeaderboard, emptyMessage: "No participants yet." }), _jsx(EliminationTicker, { events: events })] })] }));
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
    return (_jsxs("div", { className: "panel panel--admin", children: [_jsxs("header", { className: "panel__header", children: [_jsx("h2", { children: "Admin control" }), _jsx("span", { className: "panel__badge panel__badge--admin", children: "Admin" })] }), _jsxs("div", { className: "panel__body admin", children: [_jsxs("div", { className: "admin__actions", children: [_jsx("button", { className: "button button--primary", disabled: Boolean(gameState && !gameState.registrationOpen) || closeRegistrationMutation.isPending, onClick: () => closeRegistrationMutation.mutate(), children: closeRegistrationMutation.isPending
                                    ? "Closing..."
                                    : gameState?.registrationOpen
                                        ? "Close registration"
                                        : "Registration closed" }), _jsx("button", { className: "button button--ghost", disabled: reassignTargetsMutation.isPending, onClick: () => reassignTargetsMutation.mutate(), children: reassignTargetsMutation.isPending ? "Reassigning..." : "Reassign targets" })] }), _jsxs("div", { className: "admin__list", children: [_jsx("h3", { children: "Player overview" }), _jsx("ul", { children: players?.map((player) => (_jsxs("li", { className: "admin__player", children: [_jsxs("div", { children: [_jsx("span", { className: "admin__player-name", children: player.nickname }), _jsxs("span", { className: "admin__player-meta", children: [player.email, " \u00B7 ", player.isAdmin ? "Admin" : "Player"] })] }), _jsxs("div", { className: "admin__player-target", children: ["Target: ", player.currentTarget ? player.currentTarget : "—"] })] }, player.id))) })] })] })] }));
}
