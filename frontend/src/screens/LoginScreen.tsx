import React, { useRef, useState } from 'react';
import { View, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert, Image } from 'react-native';
import { Mail, Key, Eye, EyeOff, ArrowRight, ShieldCheck } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authService } from '../services/authService';
import { T } from '../components/Typography';
import { Colors } from '../theme/tokens';
import { supabase } from '../lib/supabase';

export default function LoginScreen() {
  const navigation = useNavigation<any>();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [conferenceName, setConferenceName] = useState('BRICC Festival');
  const passwordRef = useRef<TextInput>(null);

  React.useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data } = await supabase.from('system_settings').select('config_json').single();
        if (data?.config_json?.conference?.name) {
          setConferenceName(data.config_json.conference.name);
        }
      } catch (err) {}
    };
    fetchSettings();
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password.');
      return;
    }
    
    try {
      setLoading(true);
      await authService.login(email, password);
      // AuthContext will automatically update and handle the navigation
    } catch (error: any) {
      console.error('Login error:', error);
      const msg = error.message || 'An error occurred during login.';
      if (Platform.OS === 'web') {
        window.alert('เข้าสู่ระบบไม่สำเร็จ : ' + msg);
      } else {
        Alert.alert('Login Failed', msg);
      }
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.paper }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} bounces={false} keyboardShouldPersistTaps="handled">
          <View className="px-6">
            <View className="items-center mb-6">
              <View
                className="w-24 h-24 bg-white items-center justify-center shadow-md shadow-slate-200/60"
                style={{ borderRadius: 28, borderWidth: 1.5, borderColor: '#E2E8F0', padding: 8 }}
              >
                <Image
                  source={require('../../assets/bru-web-logo-en.png')}
                  resizeMode="contain"
                  style={{ width: 68, height: 68 }}
                />
              </View>
            </View>

            <View className="items-center mb-8">
              <T.ThaiTitle style={{ color: Colors.ink, textAlign: 'center', paddingHorizontal: 20 }}>
                {conferenceName}
              </T.ThaiTitle>
              <T.Label style={{ color: Colors.accent, marginTop: 10 }}>REVIEWER PORTAL</T.Label>
            </View>

            <View
              className="p-6"
              style={{
                backgroundColor: Colors.paper,
                borderRadius: 24,
                borderWidth: 1,
                borderColor: Colors.stone100,
                elevation: 4,
                shadowColor: '#64748B',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.1,
                shadowRadius: 12,
              }}
            >
              <View className="mb-5">
                <T.Label style={{ color: Colors.stone500, marginBottom: 6 }}>Email</T.Label>
                <View className="relative justify-center">
                  <View className="absolute left-3.5 z-10">
                    <Mail size={18} color={Colors.stone500} />
                  </View>
                  <TextInput
                    placeholder="name@university.ac.th"
                    placeholderTextColor="#94A3B8"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={email}
                    onChangeText={setEmail}
                    returnKeyType="next"
                    blurOnSubmit={false}
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    className="w-full pl-11 pr-4 py-3.5 bg-white text-stone-800"
                    style={{
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: Colors.stone200,
                      fontFamily: 'Sarabun_400Regular',
                      fontSize: 14,
                    }}
                  />
                </View>
              </View>

              <View className="mb-6">
                <T.Label style={{ color: Colors.stone500, marginBottom: 6 }}>Password</T.Label>
                <View className="relative justify-center">
                  <View className="absolute left-3.5 z-10">
                    <Key size={18} color={Colors.stone500} />
                  </View>
                  <TextInput
                    ref={passwordRef}
                    placeholder="••••••••"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                    returnKeyType="done"
                    onSubmitEditing={handleLogin}
                    className="w-full pl-11 pr-11 py-3.5 bg-white text-stone-800"
                    style={{
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: Colors.stone200,
                      fontFamily: 'Sarabun_400Regular',
                      fontSize: 14,
                    }}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 p-1"
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    {showPassword ? <EyeOff size={18} color={Colors.stone500} /> : <Eye size={18} color={Colors.stone500} />}
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.85}
                className="w-full py-4 flex-row items-center justify-center gap-2 rounded-2xl"
                style={{
                  backgroundColor: Colors.accent,
                  opacity: loading ? 0.7 : 1,
                  elevation: 3,
                  shadowColor: '#8B5CF6',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.25,
                  shadowRadius: 8,
                }}
              >
                {loading ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <>
                    <ShieldCheck size={18} color="white" />
                    <T.Label style={{ color: 'white' }}>เข้าสู่ระบบ</T.Label>
                  </>
                )}
              </TouchableOpacity>

              <T.Body style={{ color: Colors.stone500, textAlign: 'center', marginTop: 10 }}>
                หากเข้าใช้งานครั้งแรก โปรดตั้งรหัสผ่านผ่านลิงก์ในอีเมลคำเชิญ
              </T.Body>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
