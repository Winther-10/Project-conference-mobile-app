import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { notificationService, Notification } from '../services/notificationService';

type NotificationContextType = {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  refreshing: boolean;
  refresh: () => Promise<void>;
  markAsRead: (notifId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (notifId: string) => Promise<void>;
  deleteAllNotifications: () => Promise<void>;
};

const NotificationContext = createContext<NotificationContextType>({
  notifications: [],
  unreadCount: 0,
  loading: true,
  refreshing: false,
  refresh: async () => {},
  markAsRead: async () => {},
  markAllAsRead: async () => {},
  deleteNotification: async () => {},
  deleteAllNotifications: async () => {},
});

export const NotificationProvider = ({ children }: { children: ReactNode }) => {
  const { session } = useAuth();
  const userId = session?.user?.id;

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Derive unreadCount directly from notifications state to ensure consistency
  const unreadCount = notifications.filter(n => !n.is_read).length;

  const loadData = useCallback(async (isRefresh = false) => {
    if (!userId) {
      setNotifications([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const list = await notificationService.fetchNotifications(userId);
      setNotifications(list);
    } catch (err) {
      console.error('Error loading notification context data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  const markAsRead = useCallback(async (notifId: string) => {
    try {
      // Optimistic update
      setNotifications(prev => 
        prev.map(n => n.id === notifId ? { ...n, is_read: true } : n)
      );

      await notificationService.markAsRead(notifId);
    } catch (err) {
      console.error('Error marking notification as read:', err);
      // Revert if failed
      loadData();
    }
  }, [loadData]);

  const markAllAsRead = useCallback(async () => {
    if (!userId) return;
    try {
      // Optimistic update
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));

      await notificationService.markAllAsRead(userId);
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
      loadData();
    }
  }, [userId, loadData]);

  const deleteNotification = useCallback(async (notifId: string) => {
    try {
      // Optimistic update
      setNotifications(prev => prev.filter(n => n.id !== notifId));

      await notificationService.deleteNotification(notifId);
    } catch (err) {
      console.error('Error deleting notification:', err);
      loadData();
    }
  }, [loadData]);

  const deleteAllNotifications = useCallback(async () => {
    if (!userId) return;
    try {
      // Optimistic update
      setNotifications([]);

      await notificationService.deleteAllNotifications(userId);
    } catch (err) {
      console.error('Error deleting all notifications:', err);
      loadData();
    }
  }, [userId, loadData]);

  // Set up real-time listener
  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    loadData();

    const subscription = notificationService.listenToNotificationChanges(
      userId,
      (newNotif) => {
        // Prepend the new notification to state
        setNotifications(prev => {
          // Prevent duplicate real-time entries just in case
          if (prev.some(n => n.id === newNotif.id)) return prev;
          return [newNotif, ...prev];
        });
      },
      (deletedId) => {
        // Remove the deleted notification from state
        setNotifications(prev => prev.filter(n => n.id !== deletedId));
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [userId, loadData]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        refreshing,
        refresh: () => loadData(true),
        markAsRead,
        markAllAsRead,
        deleteNotification,
        deleteAllNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotificationCount = () => {
  const { unreadCount } = useContext(NotificationContext);
  return { unreadCount };
};

export const useNotificationContext = () => useContext(NotificationContext);
