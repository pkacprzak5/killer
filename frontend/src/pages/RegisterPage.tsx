import { FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { fetchGameState } from "../api/game";
import { useAuth } from "../context/AuthContext";

export function RegisterPage() {
    const { user, register } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: "", password: "", nickname: "" });
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const { data: gameState } = useQuery({
        queryKey: ["game", "state"],
        queryFn: fetchGameState,
        staleTime: 15 * 1000
    });

    if (user) {
        return <Navigate to="/dashboard" replace />;
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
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
        } catch (err: any) {
            setError(err.message ?? "Unable to register.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const registrationClosed = gameState && !gameState.registrationOpen;

    return (
        <div className="auth">
            <form className="auth__form glass" onSubmit={handleSubmit}>
                <h1>Join the Game</h1>
                <p>
                    Register to receive your personal elimination code and secret target once the
                    game begins.
                </p>

                <label>
                    Nickname
                    <input
                        type="text"
                        pattern="[A-Za-z0-9\\-_ ]{2,}"
                        title="Minimum 2 characters. Letters, numbers, spaces, dashes, and underscores allowed."
                        required
                        value={form.nickname}
                        onChange={(event) => setForm({ ...form, nickname: event.target.value })}
                    />
                </label>

                <label>
                    Email
                    <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(event) => setForm({ ...form, email: event.target.value })}
                    />
                </label>

                <label>
                    Password
                    <input
                        type="password"
                        required
                        minLength={6}
                        value={form.password}
                        onChange={(event) => setForm({ ...form, password: event.target.value })}
                    />
                </label>

                {registrationClosed && (
                    <div className="auth__warning">
                        Registration has been closed by the admin. You can still sign in if you already
                        have an account.
                    </div>
                )}

                {error && <div className="auth__error">{error}</div>}

                <button
                    type="submit"
                    className="button button--primary"
                    disabled={isSubmitting || registrationClosed}
                >
                    {registrationClosed
                        ? "Registration closed"
                        : isSubmitting
                            ? "Creating..."
                            : "Join the hunt"}
                </button>

                <p className="auth__footer">
                    Already have an account?{" "}
                    <Link to="/login" className="auth__link">
                        Log in
                    </Link>
                </p>
            </form>
        </div>
    );
}
