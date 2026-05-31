import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

type Props = {
    children: React.ReactNode;
};

export function SiteLayout({ children }: Props) {
    const { user, logout } = useAuth();

    return (
        <div className="layout">
            <header className="layout__header">
                <div className="layout__brand">
                    <Link to="/" className="brand__link">
                        <img src="/logo.svg" alt="Justbridge AGH" className="brand__logo" />
                        <span className="brand__title">Justbridge Killer</span>
                    </Link>
                </div>
                <nav className="layout__nav">
                    <NavLink to="/" className={({ isActive }) => `nav__link${isActive ? " active" : ""}`}>
                        Home
                    </NavLink>
                    {user && (
                        <NavLink
                            to="/dashboard"
                            className={({ isActive }) => `nav__link${isActive ? " active" : ""}`}
                        >
                            Dashboard
                        </NavLink>
                    )}
                    {!user && (
                        <>
                            <NavLink
                                to="/login"
                                className={({ isActive }) => `nav__link${isActive ? " active" : ""}`}
                            >
                                Login
                            </NavLink>
                            <NavLink
                                to="/register"
                                className={({ isActive }) =>
                                    `nav__link nav__link--accent${isActive ? " active" : ""}`
                                }
                            >
                                Register
                            </NavLink>
                        </>
                    )}
                    {user && (
                        <button className="nav__link nav__link--button" onClick={() => void logout()}>
                            Logout
                        </button>
                    )}
                </nav>
            </header>
            <main className="layout__content">{children}</main>
            <footer className="layout__footer">
                <p>Justbridge AGH / Killer registry / monitored round state</p>
            </footer>
        </div>
    );
}
