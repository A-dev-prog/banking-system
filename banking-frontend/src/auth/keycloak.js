import Keycloak from "keycloak-js";

const keycloak = new Keycloak({
  url: "http://localhost:8180",
  realm: "digital-banking-system",
  clientId: "banking-client",
});

export default keycloak;