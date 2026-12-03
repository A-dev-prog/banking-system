
import apiClient from "./axiosInstance";

export const getNotifications = () => {
  return apiClient.get("/api/v1/notifications");
};

export const getUnreadCount = () => {
  return apiClient.get("/api/v1/notifications/unread-count");
};

export const markNotificationAsRead = (notificationId) => {
  return apiClient.patch(`/api/v1/notifications/${notificationId}/read`);
};
