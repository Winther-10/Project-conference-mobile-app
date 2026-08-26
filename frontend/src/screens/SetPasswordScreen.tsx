import React, { useState, useEffect } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Key, Eye, EyeOff, ArrowLeft, ShieldCheck, CheckCircle2, Lock } from 'lucide-react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { supabase } from '../lib/supabase';
import { T } from '../components/Typography';
import { Colors } from '../theme/tokens';

/**
 * SetPasswordScreen
 * 
 * Displayed when a reviewer activates their account or opens via invitation link.
 * Matches the clean white theme and styling of LoginScreen.
 */
export default function SetPasswordScreen({ navigation }: any) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [conferenceName, setConferenceName] = useState('BRICC Festival 2026');
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  useEffect(() => {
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

  const canSubmit = password.length >= 6 && password === confirmPassword;

  const handleSetPassword = async () => {
    if (!canSubmit || loading) return;
    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        if (Platform.OS === 'web') {
          window.alert('เกิดข้อผิดพลาด: ' + error.message);
        } else {
          Alert.alert('เกิดข้อผิดพลาด', error.message);
        }
        return;
      }

      setShowSuccessModal(true);
    } catch (err: any) {
      const msg = err.message || 'Unknown error';
      if (Platform.OS === 'web') {
        window.alert('เกิดข้อผิดพลาด: ' + msg);
      } else {
        Alert.alert('เกิดข้อผิดพลาด', msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.paper }}>
      {/* Success Modal */}
      <Modal visible={showSuccessModal} transparent animationType="fade" onRequestClose={() => { setShowSuccessModal(false); navigation.replace('Login'); }}>
        <View className="flex-1 bg-black/60 items-center justify-center px-6" style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 }}>
          <Animated.View
            entering={FadeInUp.duration(300)}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 32,
              padding: 36,
              width: '100%',
              maxWidth: 400,
              alignItems: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 16 },
              shadowOpacity: 0.15,
              shadowRadius: 24,
              elevation: 20,
            }}
          >
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: 36,
                backgroundColor: '#DCFCE7',
                borderWidth: 1,
                borderColor: '#BBF7D0',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 20,
              }}
            >
              <CheckCircle2 size={36} color="#16A34A" />
            </View>

            <T.Headline className="text-xl font-bold text-slate-800 text-center mb-2" style={{ textAlign: 'center', marginBottom: 8, fontFamily: 'Sarabun_700Bold' }}>
              ตั้งรหัสผ่านสำเร็จ!
            </T.Headline>
            <T.ThaiBody className="text-sm text-slate-500 text-center leading-relaxed mb-6" style={{ textAlign: 'center', marginBottom: 24, fontFamily: 'Sarabun_400Regular' }}>
              คุณสามารถใช้อีเมลและรหัสผ่านใหม่นี้ในการเข้าสู่ระบบ Reviewer App ได้ทันที
            </T.ThaiBody>

            <TouchableOpacity
              onPress={() => {
                setShowSuccessModal(false);
                navigation.replace('Login');
              }}
              activeOpacity={0.85}
              style={{
                width: '100%',
                paddingVertical: 15,
                borderRadius: 20,
                backgroundColor: Colors.accent,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: Colors.accent,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.25,
                shadowRadius: 8,
                elevation: 4,
              }}
            >
              <T.Title style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>ไปหน้าเข้าสู่ระบบ</T.Title>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 24 }}
          bounces={false}
          keyboardShouldPersistTaps="handled"
        >
          <View className="px-6 max-w-md w-full mx-auto" style={{ maxWidth: 440, width: '100%', alignSelf: 'center' }}>
            {/* Logo */}
            <View className="items-center mb-6">
              <View
                className="w-16 h-16 bg-white items-center justify-center shadow-sm"
                style={{ borderRadius: 20, borderWidth: 1, borderColor: Colors.stone100 }}
              >
                <Image
                  source={require('../../assets/bru-web-logo-en.png')}
                  resizeMode="contain"
                  style={{ width: 46, height: 46 }}
                />
              </View>
            </View>

            {/* Header Text */}
            <View className="items-center mb-8">
              <T.ThaiTitle style={{ color: Colors.ink, textAlign: 'center', paddingHorizontal: 20 }}>
                {conferenceName}
              </T.ThaiTitle>
              <T.Label style={{ color: Colors.accent, marginTop: 8, letterSpacing: 1.5 }}>
                ตั้งรหัสผ่านสำหรับกรรมการ
              </T.Label>
            </View>

            {/* White Card */}
            <View
              className="p-6"
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 28,
                borderWidth: 1,
                borderColor: Colors.stone100,
                elevation: 4,
                shadowColor: '#64748B',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.08,
                shadowRadius: 14,
              }}
            >
              {/* Notice Banner */}
              <View className="mb-6 p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 flex-row items-start gap-3">
                <ShieldCheck size={20} color="#16A34A" style={{ marginTop: 2 }} />
                <T.ThaiBody className="flex-1 text-xs text-slate-600 leading-relaxed" style={{ fontFamily: 'Sarabun_400Regular' }}>
                  คุณได้รับเชิญเป็นกรรมการประเมินบทความ กรุณาตั้งรหัสผ่านเพื่อเข้าใช้งาน Reviewer App
                </T.ThaiBody>
              </View>

              {/* Password Input */}
              <View className="mb-5">
                <T.Label style={{ color: Colors.stone500, marginBottom: 6 }}>รหัสผ่านใหม่ (6 ตัวอักษรขึ้นไป)</T.Label>
                <View className="relative justify-center">
                  <View className="absolute left-3.5 z-10">
                    <Key size={18} color={Colors.stone500} />
                  </View>
                  <TextInput
                    placeholder="••••••••"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                    autoCapitalize="none"
                    className="w-full pl-11 pr-11 py-3.5 bg-slate-50 text-stone-800"
                    style={{
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: Colors.stone200,
                      fontFamily: 'Sarabun_400Regular',
                      fontSize: 14,
                    }}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 p-1 z-10"
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    {showPassword ? <EyeOff size={18} color={Colors.stone500} /> : <Eye size={18} color={Colors.stone500} />}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Confirm Password Input */}
              <View className="mb-6">
                <T.Label style={{ color: Colors.stone500, marginBottom: 6 }}>ยืนยันรหัสผ่าน</T.Label>
                <View className="relative justify-center">
                  <View className="absolute left-3.5 z-10">
                    <Lock size={18} color={Colors.stone500} />
                  </View>
                  <TextInput
                    placeholder="••••••••"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showConfirmPassword}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    autoCapitalize="none"
                    className="w-full pl-11 pr-11 py-3.5 bg-slate-50 text-stone-800"
                    style={{
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: (confirmPassword.length > 0 && password !== confirmPassword) ? '#FCA5A5' : Colors.stone200,
                      fontFamily: 'Sarabun_400Regular',
                      fontSize: 14,
                    }}
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 p-1 z-10"
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    {showConfirmPassword ? <EyeOff size={18} color={Colors.stone500} /> : <Eye size={18} color={Colors.stone500} />}
                  </TouchableOpacity>
                </View>
                {confirmPassword.length > 0 && password !== confirmPassword && (
                  <T.Body style={{ color: '#EF4444', fontSize: 12, marginTop: 4, marginLeft: 4 }}>
                    รหัสผ่านไม่ตรงกัน
                  </T.Body>
                )}
              </View>

              {/* Submit Button */}
              <TouchableOpacity
                onPress={handleSetPassword}
                disabled={!canSubmit || loading}
                activeOpacity={0.85}
                className="w-full py-4 flex-row items-center justify-center gap-2 rounded-2xl"
                style={{
                  backgroundColor: Colors.accent,
                  opacity: (!canSubmit || loading) ? 0.5 : 1,
                  elevation: 3,
                  shadowColor: Colors.accent,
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
                    <T.Label style={{ color: 'white' }}>ตั้งรหัสผ่าน</T.Label>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* Back to Login Link */}
            <View className="mt-8 items-center">
              <TouchableOpacity
                onPress={() => navigation.replace('Login')}
                activeOpacity={0.7}
                className="flex-row items-center justify-center gap-2 py-2 px-4"
              >
                <ArrowLeft size={16} color={Colors.stone500} />
                <T.Label style={{ color: Colors.stone500 }}>กลับไปหน้าเข้าสู่ระบบ</T.Label>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
