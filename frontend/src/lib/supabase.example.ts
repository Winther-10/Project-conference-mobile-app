import 'react-native-url-polyfill/auto';
import * as SecureStore from 'expo-secure-store';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Adapter จัดการจัดเก็บ Session Token รองรับทั้ง Mobile (SecureStore) และ Web (AsyncStorage)
 */
const PlatformAwareStorage = {
  getItem: async (key: string) => {
    if (Platform.OS === 'web') {
      return AsyncStorage.getItem(key);
    }
    return SecureStore.getItemAsync(key);
  },
  setItem: async (key: string, value: string) => {
    if (Platform.OS === 'web') {
      return AsyncStorage.setItem(key, value);
    }
    return SecureStore.setItemAsync(key, value);
  },
  removeItem: async (key: string) => {
    if (Platform.OS === 'web') {
      return AsyncStorage.removeItem(key);
    }
    return SecureStore.deleteItemAsync(key);
  },
};

// =========================================================================
// กำหนดค่าการเชื่อมต่อ Backend (Supabase Project URL & Anon Key)
// =========================================================================
const supabaseUrl = '';
const supabaseAnonKey = '';

/**
 * สร้าง Supabase Client สำหรับเรียกใช้บริการ Auth, Database และ Storage
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: PlatformAwareStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
