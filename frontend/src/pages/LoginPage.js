import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export function LoginPage() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    if (user) {
        return _jsx(Navigate, { to: "/dashboard", replace: true });
    }
    const handleSubmit = async (event) => {
        event.preventDefault();
        setError(null);
        setIsSubmitting(true);
        try {
            await login(form);
            navigate("/dashboard", { replace: true });
        }
        catch (err) {
            setError(err.message ?? "Unable to log in.");
        }
        finally {
            setIsSubmitting(false);
        }
    };
    return (_jsx("div", { className: "auth", children: _jsxs("form", { className: "auth__form glass", onSubmit: handleSubmit, children: [_jsx("h1", { children: "Player Login" }), _jsx("p", { children: "Enter your registered email and password to continue the hunt." }), _jsxs("label", { children: ["Email", _jsx("input", { type: "email", required: true, value: form.email, onChange: (event) => setForm({ ...form, email: event.target.value }) })] }), _jsxs("label", { children: ["Password", _jsx("input", { type: "password", required: true, value: form.password, onChange: (event) => setForm({ ...form, password: event.target.value }) })] }), error && _jsx("div", { className: "auth__error", children: error }), _jsx("button", { type: "submit", className: "button button--primary", disabled: isSubmitting, children: isSubmitting ? "Logging in..." : "Enter arena" }), _jsxs("p", { className: "auth__footer", children: ["Need an account?", " ", _jsx(Link, { to: "/register", className: "auth__link", children: "Register now" })] })] }) }));
}
