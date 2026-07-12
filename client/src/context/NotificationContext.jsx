import { createContext, useContext, useCallback, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import api from "../services/api";
import { getSocket } from "../services/socket";

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(() => {
    if (!user) return;
    api
      .get("/notifications")
      .then((res) => {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount ?? (res.data.notifications || []).filter((n) => !n.isRead).length);
      })
      .catch(() => {
        // Non-fatal - the bell just stays empty until the next successful load
      });
  }, [user]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return undefined;
    }

    loadNotifications();

    const socket = getSocket();
    let reconnectTimer = null;

    const register = () => socket.emit("register-user", user._id);

    const handleNotification = (notification) => {
      setNotifications((prev) => [notification, ...prev].slice(0, 100));
      setUnreadCount((prev) => prev + 1);
    };

    const handleDisconnect = () => {
      // Something elsewhere in the app (e.g. leaving a live class room, which
      // owns the same shared socket) may disconnect it. Reconnect shortly
      // after so real-time notifications keep working across the rest of the app.
      reconnectTimer = setTimeout(() => {
        socket.connect();
      }, 1500);
    };

    socket.on("connect", register);
    socket.on("notification", handleNotification);
    socket.on("disconnect", handleDisconnect);

    if (socket.connected) register();
    else socket.connect();

    return () => {
      socket.off("connect", register);
      socket.off("notification", handleNotification);
      socket.off("disconnect", handleDisconnect);
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, [user, loadNotifications]);

  const markAsRead = useCallback(async (id) => {
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await api.put(`/notifications/${id}/read`);
    } catch {
      // best-effort - a later loadNotifications() call will reconcile
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await api.put("/notifications/read-all");
    } catch {
      // best-effort
    }
  }, []);

  const removeNotification = useCallback(async (id) => {
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    try {
      await api.delete(`/notifications/${id}`);
    } catch {
      // best-effort
    }
  }, []);

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, markAsRead, markAllAsRead, removeNotification, reload: loadNotifications }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
