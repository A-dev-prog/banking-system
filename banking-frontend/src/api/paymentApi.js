
import apiClient from "./axiosInstance";

export const createPaymentOrder = (paymentData) => {
  return apiClient.post(
    "/api/v1/payments/create-order",
    paymentData
  );
};

export const getPaymentStatus = (paymentId) => {
  return apiClient.get(`/api/v1/payments/${paymentId}`);
};

export const getPaymentHistory = (accountNumber) => {
  return apiClient.get(
    `/api/v1/payments/account/${accountNumber}`
  );
};