
import Keycloak from "keycloak-js";

const keycloak = new Keycloak({
  url: import.meta.env.VITE_KEYCLOAK_URL || "http://localhost:8180",
  realm: "digital-banking-system",
  clientId: "banking-client",
});

export default keycloak;
