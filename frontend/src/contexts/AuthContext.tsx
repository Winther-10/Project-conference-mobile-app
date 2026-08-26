import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Session } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { authService } from '../services/authService';
import { evaluatorService, EvaluatorProfile } from '../services/evaluatorService';
import { notificationService } from '../services/notificationService';
import { supabase } from '../lib/supabase';

// Check if running inside Expo Go (push notifications removed from Expo Go since SDK 53)
const isExpoGo = Constants.appOwnership === 'expo' || Constants.executionEnvironment === 'storeClient';

// Helper to safely get Notifications module only outside Expo Go
let Notifications: typeof import('expo-notifications') | null = null;
if (!isExpoGo && Platform.OS !== 'web') {
  try {
    Notifications = require('expo-notifications');
    Notifications?.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  } catch (e) {
    console.warn('Failed to load expo-notifications module:', e);
  }
}

async function registerForPushNotificationsAsync() {
  if (Platform.OS === 'web') return null;

  // Skip push notification registration in Expo Go (not supported since SDK 53)
  if (isExpoGo || !Notifications) {
    console.log('Push notifications are not available in Expo Go. Use a development build for full notification support.');
    return null;
  }

  if (Platform.OS === 'android') {
    try {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    } catch (e) {
      console.warn('Failed to set notification channel:', e);
    }
  }

  if (Device.isDevice) {
    try {
      const settings = (await Notifications.getPermissionsAsync()) as any;
      let finalStatus = settings.status;
      if (finalStatus !== 'granted') {
        const request = (await Notifications.requestPermissionsAsync()) as any;
        finalStatus = request.status;
      }
      if (finalStatus !== 'granted') {
        console.log('Failed to get push token for push notification!');
        return null;
      }
      
      const projectId = 
        Constants.expoConfig?.extra?.eas?.projectId ?? 
        Constants.easConfig?.projectId;
        
      const token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
      return token;
    } catch (error) {
      console.warn('Error fetching Expo push token:', error);
      return null;
    }
  } else {
    console.log('Must use physical device for Push Notifications');
    return null;
  }
}

type AuthContextType = {
  session: Session | null;
  profile: EvaluatorProfile | null;
  isLoading: boolean;
  canEvaluatePhase2: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  session: null,
  profile: null,
  isLoading: true,
  canEvaluatePhase2: false,
  signOut: async () => {},
  refreshProfile: async () => {},
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<EvaluatorProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const handlePushRegistration = async (userId: string) => {
    try {
      const token = await registerForPushNotificationsAsync();
      if (token) {
        await notificationService.registerPushToken(userId, token);
      }
    } catch (err) {
      console.error('Failed to register push token for user:', userId, err);
    }
  };

  const signOut = async () => {
    try {
      await authService.logout();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      // Always clear local state to ensure user can return to login screen
      setSession(null);
      setProfile(null);
    }
  };

  const refreshProfile = async () => {
    if (!session?.user) return;
    try {
      const userProfile = await evaluatorService.getEvaluatorProfile(session.user.id);
      setProfile(userProfile);
    } catch (err) {
      console.error('Error refreshing profile:', err);
    }
  };

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        const { data: { session: activeSession } } = await supabase.auth.getSession();
        if (!mounted) return;

        if (activeSession) {
          setSession(activeSession);
          handlePushRegistration(activeSession.user.id);
          try {
            if (activeSession.user) {
              const userProfile = await evaluatorService.getEvaluatorProfile(activeSession.user.id);
              if (mounted) setProfile(userProfile);
            }
          } catch (err) {
            console.error('Error fetching evaluator profile (init)', err);
            if (mounted) setProfile(null);
          } finally {
            if (mounted) setIsLoading(false);
          }
        } else {
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Error fetching auth session', err);
        if (mounted) setIsLoading(false);
      }
    };
    
    initializeAuth();
    
    const subscription = authService.subscribeAuth(async (newSession) => {
      if (!mounted) return;
      
      setSession(newSession);
      if (newSession?.user) {
        handlePushRegistration(newSession.user.id);
      }
      
      try {
        if (newSession?.user) {
          const userProfile = await evaluatorService.getEvaluatorProfile(newSession.user.id);
          if (mounted) setProfile(userProfile);
        } else {
          if (mounted) setProfile(null);
        }
      } catch (err) {
        console.error('Error fetching evaluator profile (sub)', err);
        if (mounted) setProfile(null);
      } finally {
        if (mounted) setIsLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider 
      value={{ 
        session, 
        profile, 
        isLoading, 
        canEvaluatePhase2: profile?.can_evaluate_phase_2 ?? false,
        signOut,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
