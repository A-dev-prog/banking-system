import apiClient from "./axiosInstance";

export const getAccount = (accountNumber) => {
  return apiClient.get(`/api/v1/accounts/${accountNumber}`);
};

export const getMyAccount = () => {
  return apiClient.get("/api/v1/accounts/me");
};