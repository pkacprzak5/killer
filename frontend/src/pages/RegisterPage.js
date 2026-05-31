import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchGameState } from "../api/game";
import { useAuth } from "../context/AuthContext";
export function RegisterPage() {
    const { user, register } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: "", password: "", nickname: "" });
    const [error, setError] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { data: gameState } = useQuery({
        queryKey: ["game", "state"],
        queryFn: fetchGameState,
        staleTime: 15 * 1000
    });
    if (user) {
        return _jsx(Navigate, { to: "/dashboard", replace: true });
    }
    const handleSubmit = async (event) => {
        event.preventDefault();
        setError(null);
        if (gameState && !gameState.registrationOpen) {
            setError("Registration is closed by the admin.");
            return;
        }
        setIsSubmitting(true);
        try {
            await register(form);
            navigate("/dashboard", { replace: true });
        }
        catch (err) {
            setError(err.message ?? "Unable to register.");
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const registrationClosed = gameState && !gameState.registrationOpen;
    return (_jsx("div", { className: "auth", children: _jsxs("form", { className: "auth__form glass", onSubmit: handleSubmit, children: [_jsx("h1", { children: "Join the Game" }), _jsx("p", { children: "Register to receive your personal elimination code and secret target once the game begins." }), _jsxs("label", { children: ["Nickname", _jsx("input", { type: "text", pattern: "[A-Za-z0-9\\\\-_ ]{2,}", title: "Minimum 2 characters. Letters, numbers, spaces, dashes, and underscores allowed.", required: true, value: form.nickname, onChange: (event) => setForm({ ...form, nickname: event.target.value }) })] }), _jsxs("label", { children: ["Email", _jsx("input", { type: "email", required: true, value: form.email, onChange: (event) => setForm({ ...form, email: event.target.value }) })] }), _jsxs("label", { children: ["Password", _jsx("input", { type: "password", required: true, minLength: 6, value: form.password, onChange: (event) => setForm({ ...form, password: event.target.value }) })] }), registrationClosed && (_jsx("div", { className: "auth__warning", children: "Registration has been closed by the admin. You can still sign in if you already have an account." })), error && _jsx("div", { className: "auth__error", children: error }), _jsx("button", { type: "submit", className: "button button--primary", disabled: isSubmitting || registrationClosed, children: registrationClosed
                        ? "Registration closed"
                        : isSubmitting
                            ? "Creating..."
                            : "Join the hunt" }), _jsxs("p", { className: "auth__footer", children: ["Already have an account?", " ", _jsx(Link, { to: "/login", className: "auth__link", children: "Log in" })] })] }) }));
}
