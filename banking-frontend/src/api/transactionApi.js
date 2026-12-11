import apiClient from "./axiosInstance";

export const getTransactionHistory = (accountNumber) => {
  return apiClient.get(
    `/api/v1/transactions/account/${accountNumber}`
  );
};

export const getTransaction = (transactionId) => {
  return apiClient.get(`/api/v1/transactions/${transactionId}`);
};

export const transferMoney = (transferData) => {
  return apiClient.post("/api/v1/transactions/transfer", transferData);
};

export const verifyOTP = (transactionId, otp) => {
  return apiClient.post(
    `/api/v1/transactions/${transactionId}/verify`,
    null,
    {
      params: { otp },
    }
  );
};

export const getTransactionSummary = (accountNumber) =>
  apiClient.get(
    `/api/v1/transactions/account/${accountNumber}/summary`
  );

  export const triggerExpiredOTPCheck = (transactionId) => {
  return verifyOTP(transactionId, "000000");
};