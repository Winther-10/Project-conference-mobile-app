import { supabase } from '../lib/supabase';

export const authService = {
  /**
   * Login with Email and Password
   */
  login: async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    return data.session;
  },

  /**
   * Logout the current user
   */
  logout: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  },

  /**
   * Subscribe to global authentication state changes
   * This is useful for placing at the root of your App.tsx to handle session restoration.
   */
  subscribeAuth: (callback: (session: any) => void) => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(session);
    });
    return subscription;
  }
};
