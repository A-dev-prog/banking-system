import { createContext, useContext, useEffect, useState } from "react";
import keycloak from "./keycloak";

const AuthContext = createContext(null);

let initializationPromise;

function initializeKeycloak() {
  if (!initializationPromise) {
    initializationPromise = keycloak.init({
      onLoad: "login-required",
      pkceMethod: "S256",
    });
  }

  return initializationPromise;
}

export function AuthProvider({ children }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializeKeycloak()
      .then((isAuthenticated) => {
        setAuthenticated(isAuthenticated);
      })
      .catch((error) => {
        console.error("Keycloak initialization failed:", error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const login = () => keycloak.login();

  const logout = () =>
    keycloak.logout({
      redirectUri: window.location.origin,
    });

  if (loading) {
    return <div className="p-8 text-center">Checking authentication...</div>;
  }

  return (
    <AuthContext.Provider
      value={{ keycloak, authenticated, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}