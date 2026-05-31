import { FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

export function LoginPage() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (user) {
        return <Navigate to="/dashboard" replace />;
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError(null);
        setIsSubmitting(true);
        try {
            await login(form);
            navigate("/dashboard", { replace: true });
        } catch (err: any) {
            setError(err.message ?? "Unable to log in.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="auth">
            <form className="auth__form glass" onSubmit={handleSubmit}>
                <h1>Player Login</h1>
                <p>Enter your registered email and password to continue the hunt.</p>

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
                        value={form.password}
                        onChange={(event) => setForm({ ...form, password: event.target.value })}
                    />
                </label>

                {error && <div className="auth__error">{error}</div>}

                <button type="submit" className="button button--primary" disabled={isSubmitting}>
                    {isSubmitting ? "Logging in..." : "Enter arena"}
                </button>

                <p className="auth__footer">
                    Need an account?{" "}
                    <Link to="/register" className="auth__link">
                        Register now
                    </Link>
                </p>
            </form>
        </div>
    );
}
