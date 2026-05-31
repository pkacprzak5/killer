import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentUser, loginRequest, logoutRequest, registerRequest } from "../api/auth";
const AuthContext = createContext(undefined);
export function AuthProvider({ children }) {
    const queryClient = useQueryClient();
    const { data: user, status: queryStatus, isLoading, isFetching } = useQuery({
        queryKey: ["auth", "me"],
        queryFn: fetchCurrentUser,
        staleTime: 5 * 60 * 1000,
        gcTime: 10 * 60 * 1000,
        retry: false
    });
    const status = queryStatus === "pending"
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
    const value = useMemo(() => ({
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
    }), [
        user,
        status,
        isLoading,
        isFetching,
        queryStatus,
        loginMutation,
        registerMutation,
        logoutMutation
    ]);
    return _jsx(AuthContext.Provider, { value: value, children: children });
}
export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be used within AuthProvider");
    }
    return ctx;
}
