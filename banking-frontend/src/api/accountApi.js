import apiClient from "./axiosInstance";

export const getAccount = (accountNumber) => {
  return apiClient.get(`/api/v1/accounts/${accountNumber}`);
};