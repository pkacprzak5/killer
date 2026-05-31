import {
    createContext,
    useContext,
    useMemo,
    type ReactNode
} from "react";
import {
    useMutation,
    useQuery,
    useQueryClient
} from "@tanstack/react-query";

import {
    fetchCurrentUser,
    loginRequest,
    logoutRequest,
    registerRequest
} from "../api/auth";
import { User } from "../types";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthContextValue = {
    user: User | null;
    status: AuthStatus;
    isLoading: boolean;
    login: (input: { email: string; password: string }) => Promise<User>;
    register: (input: {
        email: string;
        password: string;
        nickname: string;
    }) => Promise<User>;
    logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const queryClient = useQueryClient();

    const {
        data: user,
        status: queryStatus,
        isLoading,
        isFetching
    } = useQuery({
        queryKey: ["auth", "me"],
        queryFn: fetchCurrentUser,
        staleTime: 5 * 60 * 1000,
        gcTime: 10 * 60 * 1000,
        retry: false
    });

    const status: AuthStatus =
        queryStatus === "pending"
            ? "loading"
            : user
                ? "authenticated"
                : "unauthenticated";

    const loginMutation = useMutation({
        mutationFn: loginRequest,
        onSuccess: (data) => {
            queryClient.setQueryData(["auth", "me"], data);
        }
    });

    const registerMutation = useMutation({
        mutationFn: registerRequest,
        onSuccess: (data) => {
            queryClient.setQueryData(["auth", "me"], data);
        }
    });

    const logoutMutation = useMutation({
        mutationFn: logoutRequest,
        onSuccess: () => {
            queryClient.setQueryData(["auth", "me"], null);
            queryClient.removeQueries({ queryKey: ["auth", "me"] });
            queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
        }
    });

    const value = useMemo<AuthContextValue>(
        () => ({
            user: user ?? null,
            status,
            isLoading: isLoading || isFetching || queryStatus === "pending",
            login: async (input) => {
                const result = await loginMutation.mutateAsync(input);
                return result;
            },
            register: async (input) => {
                const result = await registerMutation.mutateAsync(input);
                return result;
            },
            logout: async () => {
                await logoutMutation.mutateAsync();
            }
        }),
        [
            user,
            status,
            isLoading,
            isFetching,
            queryStatus,
            loginMutation,
            registerMutation,
            logoutMutation
        ]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be used within AuthProvider");
    }
    return ctx;
}
