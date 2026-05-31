import { Navigate, Route, Routes } from "react-router-dom";

import { useAuth } from "./context/AuthContext";
import { SiteLayout } from "./layout/SiteLayout";
import { DashboardPage } from "./pages/DashboardPage";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { LoadingScreen } from "./components/ui/LoadingScreen";

export default function App() {
    const { status } = useAuth();

    if (status === "loading") {
        return <LoadingScreen />;
    }

    return (
        <SiteLayout>
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <DashboardPage />
                        </ProtectedRoute>
                    }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </SiteLayout>
    );
}

function ProtectedRoute({ children }: { children: React.ReactElement }) {
    const { user, status } = useAuth();

    if (status === "loading") {
        return <LoadingScreen />;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return children;
}
