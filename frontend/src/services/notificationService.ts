import { supabase } from '../lib/supabase';

export interface Notification {
  id: string;
  user_id: string;
  type: 'assignment' | 'revision' | 'success' | 'announcement';
  phase: 'phase1' | 'phase2' | null;
  title: string;
  message: string;
  is_read: boolean;
  is_urgent: boolean;
  paper_id: string | null;
  paper_title: string | null;
  link: string | null;   // route name เช่น 'Phase1Assignments'
  created_at: string;
  notification_subtype?: 'deadline_warning' | 'deadline_overdue' | null;
}

export interface NotificationPreferences {
  user_id: string;
  notify_all: boolean;
  notify_announcements: boolean;
  notify_article_updates: boolean;
}

export const notificationService = {
  /**
   * Fetch user notifications (last 50 items, ordered by created_at DESC)
   */
  fetchNotifications: async (userId: string): Promise<Notification[]> => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data || [];
    } catch (err) {
      console.error('fetchNotifications Failed:', err);
      return [];
    }
  },

  /**
   * Mark a specific notification as read
   */
  markAsRead: async (notificationId: string): Promise<void> => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);

      if (error) throw error;
    } catch (err) {
      console.error('markAsRead Failed:', err);
      throw err;
    }
  },

  /**
   * Delete a specific notification
   */
  deleteNotification: async (notificationId: string): Promise<void> => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId)
        .select('id');

      if (error) throw error;

      if (!data || data.length === 0) {
        throw new Error('Delete failed: RLS may be blocking this operation');
      }
    } catch (err) {
      console.error('deleteNotification Failed:', err);
      throw err;
    }
  },

  /**
   * Delete all notifications for a specific user
   */
  deleteAllNotifications: async (userId: string): Promise<void> => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', userId)
        .select('id');

      if (error) throw error;
    } catch (err) {
      console.error('deleteAllNotifications Failed:', err);
      throw err;
    }
  },

  /**
   * Mark all notifications for a specific user as read
   */
  markAllAsRead: async (userId: string): Promise<void> => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('is_read', false);

      if (error) throw error;
    } catch (err) {
      console.error('markAllAsRead Failed:', err);
      throw err;
    }
  },

  /**
   * Get count of unread notifications for a user
   */
  getUnreadCount: async (userId: string): Promise<number> => {
    try {
      const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_read', false);

      if (error) throw error;
      return count || 0;
    } catch (err) {
      console.error('getUnreadCount Failed:', err);
      return 0;
    }
  },

  /**
   * Subscribe to new notifications in real-time
   */
  listenToNotificationChanges: (
    userId: string,
    onInsert: (payload: any) => void,
    onDelete: (id: string) => void
  ) => {
    try {
      const channelId = `notifications_${userId}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const channel = supabase.channel(channelId);
      
      channel.on('postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          try {
            onInsert(payload.new);
          } catch (e) {
            console.warn('Error handling notification insert callback:', e);
          }
        }
      )
      .on('postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          try {
            if (payload.old && payload.old.id) {
              onDelete(payload.old.id);
            }
          } catch (e) {
            console.warn('Error handling notification delete callback:', e);
          }
        }
      )
      .subscribe();

      return {
        unsubscribe: () => {
          try {
            supabase.removeChannel(channel);
          } catch (e) {
            console.warn('Error removing notification channel:', e);
          }
        }
      };
    } catch (err) {
      console.warn('Failed to subscribe to notification changes:', err);
      return { unsubscribe: () => {} };
    }
  },

  /**
   * Fetch notification preferences for a user.
   * If they do not exist, inserts defaults and returns them.
   */
  fetchPreferences: async (userId: string): Promise<NotificationPreferences | null> => {
    try {
      const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        // Create default preferences
        const defaults: NotificationPreferences = {
          user_id: userId,
          notify_all: true,
          notify_announcements: true,
          notify_article_updates: true, // Defaulting true to let them receive updates
        };
        const { data: inserted, error: insertError } = await supabase
          .from('notification_preferences')
          .insert(defaults)
          .select()
          .single();

        if (insertError) throw insertError;
        return inserted;
      }

      return data;
    } catch (err) {
      console.error('fetchPreferences Failed:', err);
      return null;
    }
  },

  /**
   * Update notification preferences
   */
  updatePreferences: async (userId: string, prefs: Partial<NotificationPreferences>): Promise<void> => {
    try {
      const { error } = await supabase
        .from('notification_preferences')
        .upsert({
          user_id: userId,
          ...prefs,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;
    } catch (err) {
      console.error('updatePreferences Failed:', err);
      throw err;
    }
  },

  /**
   * Save / Register push token in users table
   */
  registerPushToken: async (userId: string, token: string): Promise<void> => {
    try {
      const { error } = await supabase
        .from('users')
        .update({ push_token: token })
        .eq('user_id', userId);

      if (error) throw error;
      console.log('Push token registered successfully for user:', userId);
    } catch (err) {
      console.error('registerPushToken Failed:', err);
      throw err;
    }
  }
};
