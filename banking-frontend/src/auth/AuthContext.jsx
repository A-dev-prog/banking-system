
import { useEffect, useState } from "react";
import AuthContext from "./AuthContext";
import keycloak from "./keycloak";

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

  const logout = async () => {
    try {
      await keycloak.logout({
        redirectUri: window.location.origin,
      });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        Checking authentication...
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        keycloak,
        authenticated,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
