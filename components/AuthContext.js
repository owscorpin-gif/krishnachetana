"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        // Persist session
        const storedUser = localStorage.getItem("ky_user");
        if (storedUser) {
            setUser(JSON.parse(storedUser));
        }
        setIsLoading(false);
    }, []);

    const login = (email, password, role = "user") => {
        // Mock authentication logic
        const mockUser = {
            id: role === "admin" ? "admin_001" : "user_123",
            name: role === "admin" ? "Aditya Sharma" : "Govinda Dev",
            email: email,
            role: role,
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`
        };

        setUser(mockUser);
        localStorage.setItem("ky_user", JSON.stringify(mockUser));

        if (role === "admin") {
            router.push("/admin/dashboard");
        } else {
            router.push("/dashboard");
        }
    };

    const signup = (name, email, password) => {
        const newUser = {
            id: `user_${Math.floor(Math.random() * 1000)}`,
            name: name,
            email: email,
            role: "user",
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`
        };
        setUser(newUser);
        localStorage.setItem("ky_user", JSON.stringify(newUser));
        router.push("/dashboard");
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem("ky_user");
        router.push("/");
    };

    return (
        <AuthContext.Provider value={{ user, isLoading, login, signup, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};
