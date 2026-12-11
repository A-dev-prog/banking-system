
import { useState } from "react";
import {
  Bell,
  Search,
  ChevronDown,
  Check,
  LogOut,
} from "lucide-react";

import {
  getNotifications,
  getUnreadCount,
  markNotificationAsRead,
} from "../api/notificationApi";

import { useAuth } from "../auth/useAuth";

function Header() {
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const { logout } = useAuth();

  const handleBellClick = async () => {
    const isOpening = !showNotifications;
    setShowNotifications(isOpening);

    if (isOpening) {
      try {
        setLoading(true);

        const [notificationResponse, countResponse] = await Promise.all([
          getNotifications(),
          getUnreadCount(),
        ]);

        setNotifications(notificationResponse.data);
        setUnreadCount(countResponse.data);
      } catch (error) {
        console.error("Failed to fetch notifications:", error);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await markNotificationAsRead(id);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === id
            ? { ...notification, read: true }
            : notification
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  return (
    <header className="flex min-h-20 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
      <div className="min-w-0">
        <h2 className="text-lg font-bold text-[#172B4D] sm:text-xl">
          Dashboard
        </h2>
        <p className="text-xs text-slate-500 sm:text-sm">
          Welcome back! Here's your financial overview.
        </p>
      </div>

      <div className="flex items-center gap-2 sm:gap-5">
        <div className="hidden items-center gap-2 rounded-xl bg-slate-100 px-3 py-2.5 lg:flex">
          <Search size={18} className="text-slate-400" />
          <input
            type="text"
            placeholder="Search..."
            className="w-32 bg-transparent text-sm outline-none"
          />
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={handleBellClick}
            className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100"
          >
            <Bell size={21} />

            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 z-50 mt-3 w-80 rounded-xl border border-slate-200 bg-white shadow-xl sm:w-96">
              <div className="flex items-center justify-between border-b border-slate-100 p-4">
                <h3 className="font-semibold text-[#172B4D]">
                  Notifications
                </h3>
                <span className="text-xs text-slate-500">
                  {unreadCount} unread
                </span>
              </div>

              <div className="max-h-96 overflow-y-auto">
                {loading ? (
                  <p className="p-5 text-center text-sm text-slate-500">
                    Loading notifications...
                  </p>
                ) : notifications.length === 0 ? (
                  <p className="p-5 text-center text-sm text-slate-500">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`border-b border-slate-100 p-4 ${
                        !notification.read ? "bg-blue-50/50" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[#172B4D]">
                            {notification.title}
                          </p>

                          <p className="mt-1 text-sm text-slate-600">
                            {notification.message}
                          </p>

                          <p className="mt-2 text-xs text-slate-400">
                            {notification.createdAt
                              ? new Date(
                                  notification.createdAt
                                ).toLocaleString()
                              : ""}
                          </p>
                        </div>

                        {!notification.read && (
                          <button
                            onClick={() =>
                              handleMarkAsRead(notification.id)
                            }
                            title="Mark as read"
                            className="rounded-lg p-1 text-blue-600 hover:bg-blue-100"
                          >
                            <Check size={17} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile and Logout */}
        <div className="relative">
          <button
            onClick={() =>
              setShowProfileMenu((previous) => !previous)
            }
            className="flex items-center gap-2"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
              AT
            </div>

            <div className="hidden text-left sm:block">
              <p className="text-sm font-semibold text-[#172B4D]">
                Account Holder
              </p>
              <p className="text-xs text-slate-500">Customer</p>
            </div>

            <ChevronDown size={16} className="text-slate-400" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 z-50 mt-3 w-44 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
              <button
                onClick={logout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
