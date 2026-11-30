import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useState,
    type ReactNode
} from "react";

// User information ka TypeScript structure
export interface AuthUser {
    _id?: string;
    id?: string;
    name: string;
    email: string;
    phone?: string;
    role?: string;
}

// Context mein available functions aur values
interface AuthContextType {
    user: AuthUser | null;
    token: string | null;
    isAuthenticated: boolean;
    login: (token: string, user: AuthUser) => void;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// localStorage se saved user read karna
const getStoredUser = (): AuthUser | null => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser) {
        return null;
    }

    try {
        return JSON.parse(storedUser) as AuthUser;
    } catch {
        localStorage.removeItem("user");
        return null;
    }
};

// Provider component
export const AuthProvider = ({ children }: { children: ReactNode }) => {

    const [token, setToken] = useState<string | null>(
        () => localStorage.getItem("token")
    );

    const [user, setUser] = useState<AuthUser | null>(
        () => getStoredUser()
    );

    // Login function
    const login = useCallback((newToken: string, newUser: AuthUser) => {

        localStorage.setItem("token", newToken);
        localStorage.setItem("user", JSON.stringify(newUser));

        setToken(newToken);
        setUser(newUser);

    }, []);

    // Logout function
    const logout = useCallback(() => {

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setToken(null);
        setUser(null);

    }, []);

    const value = useMemo(() => ({
        user,
        token,
        isAuthenticated: Boolean(token),
        login,
        logout
    }), [user, token, login, logout]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// Context use karne ke liye custom hook
export const useAuth = () => {

    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
};