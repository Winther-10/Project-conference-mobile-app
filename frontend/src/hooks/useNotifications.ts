import { useNotificationContext } from '../contexts/NotificationContext';

export function useNotifications() {
  return useNotificationContext();
}

