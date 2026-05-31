import axios from "axios";

export const api = axios.create({
    baseURL: "/api",
    withCredentials: true,
    headers: {
        "Content-Type": "application/json"
    }
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response) {
            return Promise.reject({
                status: error.response.status,
                message:
                    error.response.data?.description ||
                    error.response.data?.message ||
                    error.message
            });
        }
        return Promise.reject(error);
    }
);
