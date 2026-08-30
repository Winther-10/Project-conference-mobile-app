import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, ScrollView, Image, Switch, ActivityIndicator, TextInput, Alert, Platform, Modal, BackHandler } from 'react-native';
import {
  User, Bell, ShieldCheck, FileCheck, LogOut, ChevronRight,
  Smartphone, Mail, Lock, Languages, Moon, Info, Menu, Settings,
  Shield, Key, History, HelpCircle, ArrowRight, BadgeCheck, RefreshCw, X, ChevronLeft,
  Camera, Zap, ChevronDown, Plus, CheckCircle2, Eye, EyeOff,
  Phone, Building2, Clock, Globe, AlertCircle
} from 'lucide-react-native';
import { useNavigation, useRoute, DrawerActions } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { evaluatorService } from '../services/evaluatorService';
import { T } from '../components/Typography';
import { Colors, Radius, Space } from '../theme/tokens';
import { LinearGradient } from 'expo-linear-gradient';
import { AppHeader } from '../components/AppHeader';
import { GuidelinesTab } from './GuidelinesTab';
import { notificationService, NotificationPreferences } from '../services/notificationService';
import { supabase } from '../lib/supabase';
import { SearchableSelect } from '../components/SearchableSelect';
import { PREFIXES_TH, PREFIXES_EN, ACADEMIC_POSITIONS, THAI_UNIVERSITIES } from '../utils/constants';

export default function SettingsScreen() {
  const route = useRoute();
  const navigation = useNavigation<any>();
  const { profile, session, signOut, refreshProfile } = useAuth();
  const [currentTab, setCurrentTab] = useState<'main' | 'profile' | 'notifications' | 'guidelines' | 'security' | 'help' | 'about'>('main');
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Handle Android Hardware Back Button to return to Settings main menu instead of exiting screen
  useEffect(() => {
    const onBackPress = () => {
      if (currentTab !== 'main') {
        setCurrentTab('main');
        return true; // Intercept hardware back button
      }
      return false; // Let default navigation back occur when on main tab
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backHandler.remove();
  }, [currentTab]);

  useEffect(() => {
    if (route.params && (route.params as any).tab) {
      setCurrentTab((route.params as any).tab);
    }
  }, [route.params]);

  const handleSignOut = () => {
    setShowLogoutModal(true);
  };

  const renderContent = () => {
    switch (currentTab) {
      case 'profile': return <ProfileTab onBack={() => setCurrentTab('main')} />;
      case 'notifications': return <NotificationsTab onBack={() => setCurrentTab('main')} />;
      case 'guidelines': return <GuidelinesTab onBack={() => setCurrentTab('main')} />;
      case 'security': return <SecurityTab onBack={() => setCurrentTab('main')} />;
      case 'help': return <HelpTab onBack={() => setCurrentTab('main')} />;
      case 'about': return <AboutTab onBack={() => setCurrentTab('main')} />;
      default: return (
        <ScrollView style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }} className="flex-1" contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
          {/* Hero Profile Card */}
          <View
            style={{ paddingHorizontal: 24, paddingTop: 20 }}
          >
            <LinearGradient
              colors={['#A2CB8B', '#5A9E3A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="rounded-[32px] p-7 shadow-xl shadow-green-200 relative overflow-hidden"
            >
              <View className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full" />
              <View className="absolute -bottom-8 -left-8 w-32 h-32 bg-green-400/20 rounded-full" />

              <View className="flex-row items-center gap-4">
                <View className="relative">
                  <View className="w-16 h-16 bg-white/20 rounded-2xl items-center justify-center border-2 border-white/30 backdrop-blur-md overflow-hidden">
                    {profile?.avatar_url ? (
                      <Image source={{ uri: profile.avatar_url }} style={{ width: '100%', height: '100%', borderRadius: 16 }} resizeMode="cover" />
                    ) : (
                      <User size={32} color="white" />
                    )}
                  </View>
                  <View className="absolute -bottom-1 -right-1 bg-emerald-500 w-6 h-6 rounded-full border-2 border-white items-center justify-center shadow-sm">
                    <CheckCircle2 size={12} color="white" strokeWidth={3} />
                  </View>
                </View>
                <View className="flex-1 min-w-0 pr-1">
                  <T.Display
                    className="text-white font-bold mb-1"
                    style={{ fontFamily: 'Sarabun_700Bold', fontSize: 16, lineHeight: 22 }}
                    numberOfLines={1}
                    adjustsFontSizeToFit={true}
                    minimumFontScale={0.7}
                  >
                    {[profile?.title, profile?.first_name_th, profile?.last_name_th].filter(Boolean).join(' ') || profile?.name || 'กรรมการประเมิน'}
                  </T.Display>
                  <View className="bg-white/20 self-start px-2.5 py-0.5 rounded-lg border border-white/10">
                    <T.Label className="text-white/90 text-[10px] font-bold tracking-wider uppercase">
                      ID : {(session?.user?.id || '').substring(0, 8) || 'REVIEWER'}
                    </T.Label>
                  </View>
                </View>
              </View>

              <View className="h-px bg-white/15 w-full my-5" />

              <View className="flex-row justify-between items-center">
                <View>
                  <T.Label className="text-white/70 text-[11px] mb-0.5">สถานะสมาชิก</T.Label>
                  <T.Title className="text-white text-sm font-bold">Verified Reviewer</T.Title>
                </View>
                <TouchableOpacity
                  onPress={() => setCurrentTab('profile')}
                  activeOpacity={0.8}
                  className="bg-white px-4 py-2 rounded-xl shadow-sm"
                >
                  <T.Label className="text-green-700 text-xs font-bold">แก้ไขโปรไฟล์</T.Label>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </View>

          {/* Settings Groups */}
          <View className="px-6 mt-8">
            <T.Label className="text-slate-400 mb-3.5 ml-2 font-bold tracking-widest uppercase text-[11px]">
              การจัดการระบบ
            </T.Label>

            <View className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
              <MenuRow
                icon={User}
                label="ข้อมูลส่วนตัว"
                desc="อัปเดตข้อมูลและสังกัดของคุณ"
                color="#5A9E3A"
                bgColor="#ECFDF5"
                onPress={() => setCurrentTab('profile')}
                showBorder
              />
              <MenuRow
                icon={Bell}
                label="การแจ้งเตือน"
                desc="ตั้งค่าการเตือนและข่าวสาร"
                color="#D97706"
                bgColor="#FFFBEB"
                onPress={() => setCurrentTab('notifications')}
                showBorder
              />
              <MenuRow
                icon={FileCheck}
                label="เกณฑ์การประเมิน"
                desc="โครงสร้างคะแนนและเกณฑ์การตัดสิน"
                color="#059669"
                bgColor="#D1FAE5"
                onPress={() => setCurrentTab('guidelines')}
                showBorder
              />
              <MenuRow
                icon={ShieldCheck}
                label="ความปลอดภัย"
                desc="เปลี่ยนรหัสผ่านและการเข้าถึง"
                color="#2563EB"
                bgColor="#EFF6FF"
                onPress={() => setCurrentTab('security')}
              />
            </View>

            <T.Label className="text-slate-400 mb-3.5 mt-8 ml-2 font-bold tracking-widest uppercase text-[11px]">
              สนับสนุน
            </T.Label>
            <View className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
              <MenuRow
                icon={HelpCircle}
                label="ช่วยเหลือและคำแนะนำ"
                desc="ติดต่อทีมงานหรือดูคำถามที่พบบ่อย"
                color="#4F46E5"
                bgColor="#EEF2FF"
                onPress={() => setCurrentTab('help')}
                showBorder
              />
              <MenuRow
                icon={Info}
                label="เกี่ยวกับแอปพลิเคชัน"
                desc="เวอร์ชัน 1.2.0 (Build 85)"
                color="#64748B"
                bgColor="#F8FAFC"
                onPress={() => setCurrentTab('about')}
              />
            </View>

            {/* Logout Button */}
            <TouchableOpacity
              onPress={handleSignOut}
              activeOpacity={0.7}
              className="mt-8 mb-20 bg-rose-50 border border-rose-100 py-4 rounded-[20px] flex-row justify-center items-center gap-2.5"
            >
              <LogOut size={18} color="#E11D48" />
              <T.Title className="text-rose-600 font-bold text-sm">ออกจากระบบ</T.Title>
            </TouchableOpacity>
          </View>
        </ScrollView>
      );
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }} edges={['top']}>
      {currentTab === 'main' && (
        <AppHeader
          title="ตั้งค่าระบบ"
          subtitle="APP SETTINGS"
          leftAction={{
            icon: Menu,
            onPress: () => navigation.dispatch(DrawerActions.openDrawer()),
            accessibilityLabel: 'Open menu',
          }}
          rightAction={{
            icon: Settings,
            onPress: () => { },
            accessibilityLabel: 'Settings',
          }}
        />
      )}
      {/* Custom Logout Confirmation Modal */}
      <Modal visible={showLogoutModal} transparent animationType="fade" onRequestClose={() => setShowLogoutModal(false)}>
        <View className="flex-1 bg-black/60 items-center justify-center px-6" style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 }}>
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 32,
              padding: 32,
              width: '100%',
              maxWidth: 380,
              alignItems: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 16 },
              shadowOpacity: 0.15,
              shadowRadius: 24,
              elevation: 20,
            }}
          >
            {/* Red Logout Icon Circle */}
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: 36,
                backgroundColor: '#FEE2E2',
                borderWidth: 1,
                borderColor: '#FECACA',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 20,
              }}
            >
              <LogOut size={34} color="#EF4444" style={{ marginLeft: 2 }} />
            </View>

            {/* Modal Title */}
            <T.Headline className="text-xl font-bold text-slate-800 text-center mb-2" style={{ textAlign: 'center', marginBottom: 8, fontFamily: 'Sarabun_700Bold' }}>
              ออกจากระบบ?
            </T.Headline>

            {/* Modal Description */}
            <T.ThaiBody className="text-sm text-slate-500 text-center leading-relaxed mb-8" style={{ textAlign: 'center', marginBottom: 28, fontFamily: 'Sarabun_400Regular' }}>
              คุณต้องการออกจากระบบ Reviewer Portal ใช่หรือไม่? คุณจะต้องเข้าสู่ระบบใหม่อีกครั้งเพื่อประเมินบทความ
            </T.ThaiBody>

            {/* Action Buttons */}
            <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
              <TouchableOpacity
                onPress={() => setShowLogoutModal(false)}
                activeOpacity={0.7}
                style={{
                  flex: 1,
                  paddingVertical: 14,
                  borderRadius: 20,
                  backgroundColor: '#F1F5F9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <T.Title style={{ color: '#64748B', fontSize: 15, fontWeight: '700' }}>ยกเลิก</T.Title>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setShowLogoutModal(false);
                  signOut();
                }}
                activeOpacity={0.85}
                style={{
                  flex: 1,
                  paddingVertical: 14,
                  borderRadius: 20,
                  backgroundColor: '#EF4444',
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: '#EF4444',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.25,
                  shadowRadius: 8,
                  elevation: 4,
                }}
              >
                <T.Title style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>ยืนยัน</T.Title>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {renderContent()}
    </SafeAreaView>
  );
}

// --- Helper Components ---

function MenuRow({ icon: Icon, label, desc, color, bgColor, onPress, showBorder }: any) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      className={`p-4 sm:p-5 flex-row items-center gap-4 ${showBorder ? 'border-b border-slate-100' : ''}`}
    >
      <View 
        className="w-12 h-12 rounded-2xl items-center justify-center border border-slate-100 shrink-0" 
        style={{ backgroundColor: bgColor || '#F8FAFC' }}
      >
        <Icon size={22} color={color} strokeWidth={2} />
      </View>
      <View className="flex-1 min-w-0">
        <T.Title className="text-slate-800 text-[15px] font-bold mb-0.5" style={{ fontFamily: 'Sarabun_700Bold' }}>
          {label}
        </T.Title>
        <T.Label className="text-slate-400 text-[12px]" numberOfLines={1} style={{ fontFamily: 'Sarabun_400Regular' }}>
          {desc}
        </T.Label>
      </View>
      <ChevronRight size={18} color="#CBD5E1" />
    </TouchableOpacity>
  );
}

function SubScreenHeader({ title, thaiTitle, onBack }: { title: string, thaiTitle: string, onBack: () => void }) {
  return (
    <AppHeader
      title={thaiTitle}
      subtitle={title.toUpperCase()}
      leftAction={{
        icon: ChevronLeft,
        onPress: onBack,
        accessibilityLabel: 'Go back',
      }}
    />
  );
}


// --- Sub-Tabs ---

const ProfileTab = ({ onBack }: any) => {
  const { profile, session, refreshProfile } = useAuth();

  const [title, setTitle] = useState(profile?.title || '');
  const [titleEn, setTitleEn] = useState(profile?.title_en || '');
  const [firstNameTh, setFirstNameTh] = useState(profile?.first_name_th || '');
  const [lastNameTh, setLastNameTh] = useState(profile?.last_name_th || '');
  const [firstNameEn, setFirstNameEn] = useState(profile?.first_name_en || '');
  const [lastNameEn, setLastNameEn] = useState(profile?.last_name_en || '');
  const [institution, setInstitution] = useState(profile?.institution || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [avatarUri, setAvatarUri] = useState<string | null>(profile?.avatar_url || null);
  const [avatarFile, setAvatarFile] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // States for Expertise
  const [expertiseTags, setExpertiseTags] = useState<string[]>(profile?.expertise_tags || []);
  const [showAddExpertiseModal, setShowAddExpertiseModal] = useState(false);
  const [newExpertise, setNewExpertise] = useState('');
  const [isAddingTag, setIsAddingTag] = useState(false);

  // Sync state if profile changes
  useEffect(() => {
    if (profile) {
      setTitle(profile.title || '');
      setTitleEn(profile.title_en || '');
      setFirstNameTh(profile.first_name_th || '');
      setLastNameTh(profile.last_name_th || '');
      setFirstNameEn(profile.first_name_en || '');
      setLastNameEn(profile.last_name_en || '');
      setInstitution(profile.institution || '');
      setPhone(profile.phone || '');
      setAvatarUri(profile.avatar_url || null);
      setExpertiseTags(profile.expertise_tags || []);
    }
  }, [profile]);

  const initials = profile?.name ? profile.name.split(' ').map(n => n[0]).join('').toUpperCase() : 'RE';
  const reviewerIdShort = (session?.user?.id || '').substring(0, 8).toUpperCase() || 'REVIEWER';

  const showAlert = (alertTitle: string, message: string, onPressOk?: () => void) => {
    if (Platform.OS === 'web') {
      window.alert(`${alertTitle}: ${message}`);
      if (onPressOk) onPressOk();
    } else {
      Alert.alert(alertTitle, message, [
        { text: 'ตกลง', onPress: onPressOk }
      ]);
    }
  };

  const handlePickImage = async () => {
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = async (e: any) => {
        const file = e.target.files[0];
        if (file) {
          const uri = URL.createObjectURL(file);
          setAvatarUri(uri);
          setAvatarFile(file);
        }
      };
      input.click();
    }
  };

  // กรองเบอร์โทรศัพท์: รับเฉพาะตัวเลข 0-9 ตัดตัวอักษร อักขระพิเศษ และขีด (-) ออกทันที สูงสุด 10 หลัก
  const handlePhoneChange = (text: string) => {
    const numericOnly = text.replace(/[^0-9]/g, '').slice(0, 10);
    setPhone(numericOnly);
  };

  // ตรวจสอบความถูกต้องของเบอร์โทรศัพท์: ว่างได้ แต่ถ้ากรอกต้องครบ 10 หลัก
  const isPhoneValid = phone.trim() === '' || phone.length === 10;
  const phoneError = (phone.length > 0 && phone.length < 10)
    ? `กรุณากรอกเบอร์โทรศัพท์ให้ครบ 10 หลัก (ปัจจุบัน ${phone.length}/10 หลัก)`
    : '';

  // ตรวจสอบว่ามีการแก้ไขข้อมูลจริงหรือไม่
  const hasChanges =
    title !== (profile?.title || '') ||
    titleEn !== (profile?.title_en || '') ||
    firstNameTh !== (profile?.first_name_th || '') ||
    lastNameTh !== (profile?.last_name_th || '') ||
    firstNameEn !== (profile?.first_name_en || '') ||
    lastNameEn !== (profile?.last_name_en || '') ||
    institution !== (profile?.institution || '') ||
    phone !== (profile?.phone || '') ||
    avatarFile !== null;

  const canSave = hasChanges && isPhoneValid && !isSaving;

  const handleSave = async () => {
    if (!canSave || !session?.user) return;
    setIsSaving(true);
    try {
      let avatarUrl = profile?.avatar_url || null;

      // 1. Upload avatar if a new one is selected
      if (avatarFile) {
        avatarUrl = await evaluatorService.uploadAvatar(session.user.id, avatarFile);
      }

      // 2. Update profile details in Supabase
      await evaluatorService.updateProfile(session.user.id, {
        title,
        title_en: titleEn,
        first_name_th: firstNameTh,
        last_name_th: lastNameTh,
        first_name_en: firstNameEn,
        last_name_en: lastNameEn,
        institution,
        phone,
        avatar_url: avatarUrl,
      });

      // 3. Refresh profile state globally
      if (refreshProfile) {
        await refreshProfile();
      }

      setShowSuccessModal(true);
    } catch (err: any) {
      console.error(err);
      showAlert('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถบันทึกข้อมูลได้');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddExpertise = async () => {
    if (!newExpertise.trim() || !session?.user) return;
    setIsAddingTag(true);
    try {
      await evaluatorService.addExpertiseTag(session.user.id, newExpertise.trim());
      if (refreshProfile) {
        await refreshProfile();
      }
      setNewExpertise('');
      setShowAddExpertiseModal(false);
    } catch (err: any) {
      console.error(err);
      showAlert('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถเพิ่มความเชี่ยวชาญได้');
    } finally {
      setIsAddingTag(false);
    }
  };

  const handleRemoveExpertise = async (label: string) => {
    if (!session?.user) return;

    const removeAction = async () => {
      try {
        await evaluatorService.removeExpertiseTag(session.user.id, label);
        if (refreshProfile) {
          await refreshProfile();
        }
      } catch (err: any) {
        console.error(err);
        showAlert('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถลบความเชี่ยวชาญได้');
      }
    };

    if (Platform.OS === 'web') {
      const confirmed = window.confirm(`คุณต้องการลบความเชี่ยวชาญ "${label}" ใช่หรือไม่?`);
      if (confirmed) {
        removeAction();
      }
      return;
    }

    Alert.alert(
      'ยืนยันการลบ',
      `คุณต้องการลบความเชี่ยวชาญ "${label}" ใช่หรือไม่?`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        { text: 'ลบ', style: 'destructive', onPress: removeAction }
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      {/* Success Modal */}
      <Modal visible={showSuccessModal} transparent animationType="fade" onRequestClose={() => { }}>
        <View className="flex-1 bg-black/60 items-center justify-center px-8" style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }}>
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 32,
              padding: 40,
              width: '100%',
              maxWidth: 420,
              alignItems: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 20 },
              shadowOpacity: 0.2,
              shadowRadius: 25,
              elevation: 24,
            }}
          >
            <View className="items-center mb-6" style={{ alignItems: 'center', marginBottom: 24 }}>
              <View className="w-20 h-20 bg-emerald-100 rounded-full items-center justify-center mb-6" style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: '#D1FAE5', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
                <CheckCircle2 size={40} color="#059669" />
              </View>
              <T.Headline className="text-2xl text-center text-slate-800 mb-2" style={{ textAlign: 'center', marginBottom: 8 }}>บันทึกข้อมูลสำเร็จ!</T.Headline>
              <T.ThaiBody className="text-center text-slate-500 leading-relaxed" style={{ fontFamily: 'Sarabun_400Regular', textAlign: 'center' }}>
                บันทึกผลการเปลี่ยนแปลงข้อมูลโปรไฟล์เรียบร้อยแล้ว
              </T.ThaiBody>
            </View>

            <View style={{ width: '100%', marginTop: 8 }}>
              <TouchableOpacity
                onPress={() => {
                  setShowSuccessModal(false);
                  onBack();
                }}
                className="w-full py-5 rounded-[24px] items-center shadow-lg shadow-green-200"
                style={{ backgroundColor: '#5A9E3A', width: '100%', borderRadius: 24, paddingVertical: 18, alignItems: 'center' }}
              >
                <T.Title color="white" style={{ color: '#FFFFFF' }}>กลับไปหน้าตั้งค่าระบบ</T.Title>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Expertise Modal */}
      <Modal visible={showAddExpertiseModal} transparent animationType="fade" onRequestClose={() => setShowAddExpertiseModal(false)}>
        <View className="flex-1 bg-black/60 items-center justify-center px-8" style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }}>
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 32,
              padding: 32,
              width: '100%',
              maxWidth: 420,
              alignItems: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 20 },
              shadowOpacity: 0.2,
              shadowRadius: 25,
              elevation: 24,
            }}
          >
            <View className="items-center mb-6" style={{ alignItems: 'center', marginBottom: 20 }}>
              <View className="w-16 h-16 bg-amber-100 rounded-full items-center justify-center mb-4" style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center' }}>
                <Zap size={32} color="#D97706" fill="#D97706" />
              </View>
              <T.Headline className="text-xl text-center text-slate-800 mb-2" style={{ textAlign: 'center' }}>เพิ่มความเชี่ยวชาญ</T.Headline>
              <T.ThaiBody className="text-center text-slate-500 leading-relaxed" style={{ fontFamily: 'Sarabun_400Regular', textAlign: 'center', fontSize: 13 }}>
                ระบุความเชี่ยวชาญหรือสาขาวิชาที่คุณมีความชำนาญ
              </T.ThaiBody>
            </View>

            <View style={{ width: '100%', marginBottom: 24 }}>
              <View className="rounded-2xl px-4 py-1.5 border bg-white border-slate-200" style={{ borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, paddingHorizontal: 16 }}>
                <TextInput
                  value={newExpertise}
                  onChangeText={setNewExpertise}
                  placeholder="เช่น Machine Learning, UX/UI, IoT"
                  placeholderTextColor="#CBD5E1"
                  autoFocus
                  className="text-slate-800"
                  style={{
                    fontFamily: 'Sarabun_500Medium',
                    color: '#1E293B',
                    outlineStyle: 'none',
                    paddingVertical: 10,
                    fontSize: 15,
                  } as any}
                />
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
              <TouchableOpacity
                onPress={() => {
                  setNewExpertise('');
                  setShowAddExpertiseModal(false);
                }}
                className="flex-1 py-4 rounded-[20px] items-center border border-slate-200 bg-slate-50"
                style={{ flex: 1, borderRadius: 20, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' }}
              >
                <T.Title className="text-slate-500 font-bold" style={{ color: '#64748B' }}>ยกเลิก</T.Title>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleAddExpertise}
                disabled={isAddingTag || !newExpertise.trim()}
                className="flex-1 py-4 rounded-[20px] items-center shadow-lg"
                style={{
                  flex: 1,
                  backgroundColor: '#5A9E3A',
                  borderRadius: 20,
                  paddingVertical: 14,
                  alignItems: 'center',
                  opacity: (isAddingTag || !newExpertise.trim()) ? 0.7 : 1
                }}
              >
                {isAddingTag ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <T.Title color="white" style={{ color: '#FFFFFF', fontWeight: 'bold' }}>เพิ่มข้อมูล</T.Title>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <SubScreenHeader title="Profile" thaiTitle="ข้อมูลส่วนตัว" onBack={onBack} />
      <ScrollView style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }} className="flex-1" contentContainerStyle={{ padding: 24, paddingTop: 16, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>

        {/* Top Profile Card */}
        <View
          className="bg-white rounded-[32px] border border-slate-100 shadow-sm"
          style={{ paddingTop: 28, paddingBottom: 22, paddingHorizontal: 24, alignItems: 'center', marginBottom: 16 }}
        >
          <View className="relative mb-4 self-center">
            <View className="w-32 h-32 rounded-full bg-slate-50 items-center justify-center border-8 border-white shadow-xl shadow-slate-200 overflow-hidden">
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={{ width: '100%', height: '100%', borderRadius: 9999 }} resizeMode="cover" />
              ) : (
                <T.Display className="text-green-600 text-3xl font-bold">{initials.substring(0, 2)}</T.Display>
              )}
            </View>
            <TouchableOpacity
              onPress={handlePickImage}
              activeOpacity={0.8}
              className="absolute bottom-0 right-0 w-11 h-11 rounded-full border-4 border-white items-center justify-center shadow-lg"
              style={{ backgroundColor: '#5A9E3A' }}
            >
              <Camera size={18} color="white" />
            </TouchableOpacity>
          </View>
          <T.Display
            className="text-slate-800 text-lg sm:text-xl mb-2.5 text-center font-bold"
            numberOfLines={1}
            adjustsFontSizeToFit={true}
            minimumFontScale={0.75}
          >
            {[title, firstNameTh, lastNameTh].filter(Boolean).join(' ') || profile?.name || 'Reviewer Name'}
          </T.Display>
          <View
            style={{
              backgroundColor: '#F0FDF4',
              paddingHorizontal: 20,
              paddingVertical: 7,
              borderRadius: 9999,
              borderWidth: 1,
              borderColor: '#DCFCE7',
              alignSelf: 'center',
              marginTop: 4,
              marginBottom: 4,
            }}
          >
            <T.Label style={{ color: '#16A34A', fontWeight: '700', fontSize: 13 }}>ID : REV-{reviewerIdShort}</T.Label>
          </View>
        </View>

        {/* General Info Section */}
        <View className="bg-white rounded-[40px] p-7 border border-slate-100 shadow-sm mb-5">
          <View className="flex-row items-center gap-3 mb-5">
            <User size={18} color="#5A9E3A" />
            <T.Title className="text-lg">ข้อมูลทั่วไป</T.Title>
          </View>

          <View className="h-px bg-slate-50 w-full mb-6" />

          {/* 1. คำนำหน้าชื่อ (ไทย) */}
          <SearchableSelect
            label="คำนำหน้าชื่อ (ไทย)"
            value={title}
            options={PREFIXES_TH}
            placeholder="เลือก / พิมพ์คำนำหน้า"
            onSelect={setTitle}
          />

          {/* 2. ชื่อจริง (ไทย) */}
          <ProfileInput label="ชื่อจริง (ไทย)" value={firstNameTh} onChangeText={setFirstNameTh} placeholder="ชื่อจริงภาษาไทย" />

          {/* 3. นามสกุล (ไทย) */}
          <ProfileInput label="นามสกุล (ไทย)" value={lastNameTh} onChangeText={setLastNameTh} placeholder="นามสกุลภาษาไทย" />

          {/* 4. คำนำหน้าชื่อ (อังกฤษ) */}
          <SearchableSelect
            label="คำนำหน้าชื่อ (อังกฤษ)"
            value={titleEn}
            options={PREFIXES_EN}
            placeholder="Select / type title"
            onSelect={setTitleEn}
          />

          {/* 5. ชื่อจริง (อังกฤษ) */}
          <ProfileInput label="ชื่อจริง (อังกฤษ)" value={firstNameEn} onChangeText={setFirstNameEn} placeholder="First name" />

          {/* 6. นามสกุล (อังกฤษ) */}
          <ProfileInput label="นามสกุล (อังกฤษ)" value={lastNameEn} onChangeText={setLastNameEn} placeholder="Last name" />

          {/* 7. เบอร์โทรศัพท์ */}
          <ProfileInput
            label="เบอร์โทรศัพท์"
            value={phone}
            onChangeText={handlePhoneChange}
            placeholder="08XXXXXXXX (เฉพาะตัวเลข 10 หลัก)"
            keyboardType="numeric"
            maxLength={10}
            error={phoneError}
            hint={!phoneError && phone ? "กรอกครบ 10 หลักแล้ว" : "กรุณากรอกเฉพาะตัวเลข 10 หลัก ไม่ต้องใส่เครื่องหมายขีด (-)"}
          />

          {/* 9. มหาวิทยาลัย/หน่วยงาน (INSTITUTION) */}
          <SearchableSelect
            label="มหาวิทยาลัย/หน่วยงาน (INSTITUTION)"
            value={institution}
            options={THAI_UNIVERSITIES}
            placeholder="เลือก / พิมพ์ชื่อสถาบัน"
            onSelect={setInstitution}
          />

          {/* 10. อีเมล */}
          <ProfileInput label="อีเมล" value={profile?.email || ''} disabled />
        </View>

        {/* Expertise Section */}
        <View className="bg-white rounded-[40px] p-7 border border-slate-100 shadow-sm">
          <View className="flex-row items-center gap-3 mb-5">
            <Zap size={18} color="#F59E0B" fill="#F59E0B" />
            <T.Title className="text-lg">ความเชี่ยวชาญ</T.Title>
          </View>

          <View className="h-px bg-slate-50 w-full mb-6" />

          <View className="flex-row flex-wrap gap-3 mb-4">
            {expertiseTags.map((tag) => (
              <ExpertiseTag key={tag} label={tag} onRemove={() => handleRemoveExpertise(tag)} />
            ))}

            <TouchableOpacity
              onPress={() => setShowAddExpertiseModal(true)}
              className="flex-row items-center gap-2 px-5 py-3 rounded-2xl border border-slate-200 border-dashed bg-slate-50/50"
            >
              <Plus size={16} color="#94A3B8" />
              <T.Label className="text-slate-500">เพิ่มความเชี่ยวชาญ</T.Label>
            </TouchableOpacity>
          </View>
        </View>

        {/* Dynamic Save Button: Dark green when has changes & valid, Light/Muted when no changes */}
        <TouchableOpacity
          onPress={handleSave}
          disabled={!canSave}
          activeOpacity={0.85}
          className="mt-8 py-5 rounded-[28px] items-center flex-row justify-center gap-2.5"
          style={{
            backgroundColor: canSave ? '#5A9E3A' : '#E2E8F0',
            shadowColor: canSave ? '#5A9E3A' : 'transparent',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: canSave ? 0.35 : 0,
            shadowRadius: 10,
            elevation: canSave ? 5 : 0,
          }}
        >
          {isSaving ? (
            <>
              <ActivityIndicator color="white" size="small" />
              <T.Title className="text-white font-bold text-lg">กำลังบันทึก...</T.Title>
            </>
          ) : canSave ? (
            <>
              <CheckCircle2 size={20} color="white" />
              <T.Title className="text-white font-bold text-lg">บันทึกการเปลี่ยนแปลง</T.Title>
            </>
          ) : (
            <T.Title className="text-slate-400 font-bold text-lg">
              {phoneError ? 'กรุณากรอกเบอร์โทรศัพท์ให้ครบ 10 หลัก' : 'ไม่มีการเปลี่ยนแปลง'}
            </T.Title>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const ProfileInput = ({ label, value, onChangeText, disabled, placeholder, keyboardType, maxLength, error, hint }: any) => (
  <View className="mb-5">
    <View className="flex-row items-center justify-between mb-2 ml-1">
      <T.Label className="text-slate-400 font-bold text-[12px] uppercase tracking-wider" style={{ fontFamily: 'Sarabun_700Bold' }}>{label}</T.Label>
      {maxLength && !disabled && (
        <T.Label className={`text-[11px] font-bold ${value?.length === maxLength ? 'text-emerald-600' : 'text-slate-400'}`} style={{ fontFamily: 'Sarabun_700Bold' }}>
          {value?.length || 0}/{maxLength}
        </T.Label>
      )}
    </View>
    <View className={`rounded-2xl px-5 py-1.5 border ${error ? 'border-rose-400 bg-rose-50/20' : (disabled ? 'bg-slate-50 border-slate-100' : 'bg-white border-slate-200')}`}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        editable={!disabled}
        placeholder={placeholder}
        placeholderTextColor="#CBD5E1"
        keyboardType={keyboardType}
        maxLength={maxLength}
        className="text-slate-800"
        style={{
          fontFamily: 'Sarabun_500Medium',
          color: disabled ? '#64748B' : '#1E293B',
          outlineStyle: 'none',
          paddingVertical: 8,
          fontSize: 15,
        } as any}
      />
    </View>
    {error ? (
      <View className="flex-row items-center gap-1 mt-1.5 ml-1">
        <AlertCircle size={12} color="#f43f5e" />
        <T.Label className="text-rose-500 text-xs font-bold" style={{ fontFamily: 'Sarabun_700Bold' }}>{error}</T.Label>
      </View>
    ) : hint ? (
      <T.Label className={`text-xs mt-1.5 ml-1 ${value?.length === maxLength ? 'text-emerald-600 font-bold' : 'text-slate-400'}`} style={{ fontFamily: 'Sarabun_400Regular' }}>{hint}</T.Label>
    ) : null}
  </View>
);

const ExpertiseTag = ({ label, onRemove }: { label: string; onRemove?: () => void }) => (
  <View className="flex-row items-center gap-2 bg-green-50 px-5 py-3 rounded-2xl border border-green-100">
    <T.Label className="text-green-700 font-bold" style={{ fontFamily: 'Sarabun_700Bold' }}>{label}</T.Label>
    <TouchableOpacity onPress={onRemove} activeOpacity={0.6}>
      <X size={14} color="#5A9E3A" strokeWidth={2.5} />
    </TouchableOpacity>
  </View>
);

const SwitchRow = ({ label, value, onValueChange, icon: Icon, color, last, disabled }: any) => {
  return (
    <View
      className={`flex-row items-center justify-between py-5 ${last ? '' : 'border-b border-slate-50'}`}
      style={{ opacity: disabled ? 0.4 : 1 }}
    >
      <View className="flex-row items-center gap-4 flex-1 pr-3">
        <View className="w-10 h-10 rounded-xl items-center justify-center border border-slate-100 shrink-0" style={{ backgroundColor: `${color}15` }}>
          <Icon size={20} color={color} />
        </View>
        <T.Title className="text-slate-700 text-[15px] font-bold" style={{ fontFamily: 'Sarabun_700Bold' }}>{label}</T.Title>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ true: '#A2CB8B', false: Platform.OS === 'web' ? '#dfdfdf' : undefined }}
      />
    </View>
  );
};

const NotificationsTab = ({ onBack }: any) => {
  const { session } = useAuth();
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    user_id: session?.user?.id || '',
    notify_all: true,
    notify_announcements: true,
    notify_article_updates: true,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!session?.user) return;
    notificationService.fetchPreferences(session.user.id)
      .then(p => {
        if (p) setPrefs(p);
      })
      .catch(err => console.error('Error fetching preferences:', err))
      .finally(() => setIsLoading(false));
  }, [session?.user?.id]);

  const handleToggle = async (key: keyof NotificationPreferences, value: boolean) => {
    if (!session?.user) return;
    const updated = { ...prefs, [key]: value };

    // If turning off notify_all, turn off sub-preferences too
    if (key === 'notify_all' && !value) {
      updated.notify_announcements = false;
      updated.notify_article_updates = false;
    }

    setPrefs(updated);
    setIsSaving(true);
    try {
      await notificationService.updatePreferences(session.user.id, updated);
    } catch (err) {
      console.error('Failed to update preferences:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <SubScreenHeader title="Notifications" thaiTitle="การแจ้งเตือน" onBack={onBack} />
      <ScrollView style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }} className="flex-1" contentContainerStyle={{ padding: 24, paddingTop: 16, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <View className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm relative">
          {isLoading ? (
            <View className="py-12 items-center justify-center">
              <ActivityIndicator size="small" color="#5A9E3A" />
              <T.Label color="#94A3B8" className="mt-4">กำลังโหลดการตั้งค่า...</T.Label>
            </View>
          ) : (
            <>
              <SwitchRow
                label="เปิดการแจ้งเตือนทั้งหมด"
                value={prefs.notify_all}
                onValueChange={(v: boolean) => handleToggle('notify_all', v)}
                icon={Bell}
                color="#5A9E3A"
              />
              <SwitchRow
                label="ข่าวสารจากผู้จัดงาน"
                value={prefs.notify_announcements}
                onValueChange={(v: boolean) => handleToggle('notify_announcements', v)}
                icon={Info}
                color="#F59E0B"
                disabled={!prefs.notify_all}
              />
              <SwitchRow
                label="การอัปเดตบทความใหม่"
                value={prefs.notify_article_updates}
                onValueChange={(v: boolean) => handleToggle('notify_article_updates', v)}
                icon={FileCheck}
                color="#10B981"
                disabled={!prefs.notify_all}
                last
              />
              {isSaving && (
                <View className="absolute bottom-2 right-6 flex-row items-center gap-1.5 opacity-60">
                  <ActivityIndicator size="small" color="#5A9E3A" style={{ transform: [{ scale: 0.7 }] }} />
                  <T.Label color="#94A3B8" className="text-[11px]">กำลังบันทึก...</T.Label>
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const SecurityTab = ({ onBack }: any) => {
  const { session } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const showAlert = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}: ${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleChangePassword = async () => {
    setErrorMessage('');
    if (!currentPassword) {
      setErrorMessage('กรุณากรอกรหัสผ่านเดิม');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setErrorMessage('รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }

    setIsSaving(true);
    try {
      // 1. Verify current password
      const userEmail = session?.user?.email;
      if (userEmail) {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: userEmail.trim().toLowerCase(),
          password: currentPassword,
        });
        if (signInErr) {
          console.log('Current password verification failed:', signInErr.message);
          throw new Error('รหัสผ่านเดิมไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง');
        }
      }

      // 2. Update to new password
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowSuccessModal(true);
    } catch (err: any) {
      console.error('Password change error:', err);
      const msg = err.message || 'ไม่สามารถเปลี่ยนรหัสผ่านได้';
      setErrorMessage(msg);
      showAlert('เกิดข้อผิดพลาด', msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      {/* Success Modal */}
      <Modal visible={showSuccessModal} transparent animationType="fade" onRequestClose={() => setShowSuccessModal(false)}>
        <View className="flex-1 bg-black/60 items-center justify-center px-8" style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }}>
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 32,
              padding: 40,
              width: '100%',
              maxWidth: 420,
              alignItems: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 20 },
              shadowOpacity: 0.2,
              shadowRadius: 25,
              elevation: 24,
            }}
          >
            <View className="items-center mb-6" style={{ alignItems: 'center', marginBottom: 24 }}>
              <View className="w-20 h-20 bg-emerald-100 rounded-full items-center justify-center mb-6" style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: '#D1FAE5', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
                <CheckCircle2 size={40} color="#059669" />
              </View>
              <T.Headline className="text-2xl text-center text-slate-800 mb-2" style={{ textAlign: 'center', marginBottom: 8, fontFamily: 'Sarabun_700Bold' }}>เปลี่ยนรหัสผ่านสำเร็จ!</T.Headline>
              <T.ThaiBody className="text-center text-slate-500 leading-relaxed" style={{ fontFamily: 'Sarabun_400Regular', textAlign: 'center' }}>
                คุณสามารถใช้รหัสผ่านใหม่นี้ในการเข้าสู่ระบบครั้งต่อไป
              </T.ThaiBody>
            </View>

            <View style={{ width: '100%', marginTop: 8 }}>
              <TouchableOpacity
                onPress={() => {
                  setShowSuccessModal(false);
                  onBack();
                }}
                className="w-full py-5 rounded-[24px] items-center shadow-lg shadow-green-200"
                style={{ backgroundColor: '#5A9E3A', width: '100%', borderRadius: 24, paddingVertical: 18, alignItems: 'center' }}
              >
                <T.Title color="white" style={{ color: '#FFFFFF', fontFamily: 'Sarabun_700Bold' }}>กลับไปหน้าตั้งค่าระบบ</T.Title>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <SubScreenHeader title="Security" thaiTitle="ความปลอดภัย" onBack={onBack} />
      <ScrollView style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }} className="flex-1" contentContainerStyle={{ padding: 24, paddingTop: 16, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        {/* Password Change Card */}
        <View
          className="bg-white rounded-[36px] border border-slate-100 shadow-sm"
          style={{ padding: 26, marginBottom: 24 }}
        >
          <View className="flex-row items-center gap-3 mb-5">
            <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: '#F0FDF4', alignItems: 'center', justifyContent: 'center' }}>
              <Lock size={18} color="#5A9E3A" />
            </View>
            <T.Title className="text-lg text-slate-800" style={{ fontFamily: 'Sarabun_700Bold' }}>เปลี่ยนรหัสผ่าน</T.Title>
          </View>

          <View className="h-px bg-slate-50 w-full mb-6" />

          {/* Current Password Input */}
          <View className="mb-5">
            <T.Label className="text-slate-400 font-bold mb-2 ml-1 text-[12px] uppercase tracking-wider" style={{ fontFamily: 'Sarabun_700Bold' }}>รหัสผ่านเดิม</T.Label>
            <View className="flex-row items-center bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 relative">
              <View style={{ marginRight: 12 }}>
                <Key size={18} color="#94A3B8" />
              </View>
              <TextInput
                className="flex-1 text-slate-800 text-[15px] pr-10"
                style={{ fontFamily: 'Sarabun_500Medium' }}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="กรอกรหัสผ่านปัจจุบัน"
                placeholderTextColor="#CBD5E1"
                secureTextEntry={!showCurrentPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                onPress={() => setShowCurrentPassword(!showCurrentPassword)}
                style={{ position: 'absolute', right: 16 }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                {showCurrentPassword ? <EyeOff size={18} color="#94A3B8" /> : <Eye size={18} color="#94A3B8" />}
              </TouchableOpacity>
            </View>
          </View>

          {/* New Password Input */}
          <View className="mb-5">
            <T.Label className="text-slate-400 font-bold mb-2 ml-1 text-[12px] uppercase tracking-wider" style={{ fontFamily: 'Sarabun_700Bold' }}>รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)</T.Label>
            <View className="flex-row items-center bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 relative">
              <View style={{ marginRight: 12 }}>
                <Key size={18} color="#94A3B8" />
              </View>
              <TextInput
                className="flex-1 text-slate-800 text-[15px] pr-10"
                style={{ fontFamily: 'Sarabun_500Medium' }}
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="••••••••"
                placeholderTextColor="#CBD5E1"
                secureTextEntry={!showNewPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                onPress={() => setShowNewPassword(!showNewPassword)}
                style={{ position: 'absolute', right: 16 }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                {showNewPassword ? <EyeOff size={18} color="#94A3B8" /> : <Eye size={18} color="#94A3B8" />}
              </TouchableOpacity>
            </View>
          </View>

          {/* Confirm Password Input */}
          <View className="mb-5">
            <T.Label className="text-slate-400 font-bold mb-2 ml-1 text-[12px] uppercase tracking-wider" style={{ fontFamily: 'Sarabun_700Bold' }}>ยืนยันรหัสผ่านใหม่</T.Label>
            <View className="flex-row items-center bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 relative">
              <View style={{ marginRight: 12 }}>
                <Key size={18} color="#94A3B8" />
              </View>
              <TextInput
                className="flex-1 text-slate-800 text-[15px] pr-10"
                style={{ fontFamily: 'Sarabun_500Medium' }}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="••••••••"
                placeholderTextColor="#CBD5E1"
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                style={{ position: 'absolute', right: 16 }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                {showConfirmPassword ? <EyeOff size={18} color="#94A3B8" /> : <Eye size={18} color="#94A3B8" />}
              </TouchableOpacity>
            </View>
          </View>

          {errorMessage ? (
            <T.Body style={{ color: '#EF4444', fontSize: 13, marginBottom: 12, marginLeft: 4, fontFamily: 'Sarabun_400Regular' }}>
              {errorMessage}
            </T.Body>
          ) : null}

          <TouchableOpacity
            onPress={handleChangePassword}
            disabled={isSaving || !currentPassword || !newPassword || !confirmPassword}
            activeOpacity={0.85}
            style={{
              backgroundColor: '#5A9E3A',
              width: '100%',
              marginTop: 16,
              marginBottom: 4,
              paddingVertical: 15,
              borderRadius: 22,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: '#5A9E3A',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.25,
              shadowRadius: 8,
              elevation: 4,
              opacity: (isSaving || !currentPassword || !newPassword || !confirmPassword) ? 0.6 : 1,
            }}
          >
            {isSaving ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <T.Title style={{ color: '#FFFFFF', fontSize: 16, fontFamily: 'Sarabun_700Bold' }}>บันทึกรหัสผ่านใหม่</T.Title>
            )}
          </TouchableOpacity>
        </View>

        {/* Active Devices Card */}
        <View
          className="bg-white border border-slate-100 rounded-[32px] shadow-sm mb-10"
          style={{ padding: 24 }}
        >
          <View className="flex-row items-center gap-3 mb-5">
            <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: '#FFFBEB', alignItems: 'center', justifyContent: 'center' }}>
              <Smartphone size={18} color="#F59E0B" />
            </View>
            <T.Title className="text-lg text-slate-800" style={{ fontFamily: 'Sarabun_700Bold' }}>อุปกรณ์ที่ใช้งานอยู่</T.Title>
          </View>

          <View className="h-px bg-slate-50 w-full mb-6" />

          <View className="flex-row items-center justify-between bg-slate-50 p-5 rounded-2xl border border-slate-100">
            <View className="flex-row items-center gap-4">
              <View className="w-12 h-12 bg-white rounded-2xl items-center justify-center border border-slate-100 shadow-sm">
                <Smartphone size={22} color="#64748B" />
              </View>
              <View>
                <T.Title className="text-[15px] text-slate-800" style={{ fontFamily: 'Sarabun_700Bold' }}>อุปกรณ์ปัจจุบัน</T.Title>
                <T.Label className="text-emerald-500 font-bold text-[10px] mt-0.5" style={{ fontFamily: 'Sarabun_700Bold' }}>ACTIVE NOW</T.Label>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const HelpTab = ({ onBack }: { onBack: () => void }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [expandAll, setExpandAll] = useState(false);

  const faqs = [
    {
      q: 'การประเมินรอบที่ 1 (Phase 1) ดำเนินการอย่างไร?',
      a: 'เป็นการประเมินบทความฉบับเต็มแบบปิดบังข้อมูลผู้แต่ง (Double-Blind) โดยประเมินตาม 4 เกณฑ์หลัก (ความสำคัญ 10 คะแนน, ระเบียบวิธี 30 คะแนน, ผลการทดลอง 40 คะแนน, การเขียนอ้างอิง 20 คะแนน รวม 100 คะแนน) และเลือกผลการตัดสิน Accept / Revision / Reject พร้อมกรอกข้อเสนอแนะหรือแนบไฟล์เพิ่มเติมได้'
    },
    {
      q: 'การประเมินรอบที่ 2 (Phase 2) หน้างานดำเนินการอย่างไร?',
      a: 'เป็นการประเมินการนำเสนอสดในห้องประชุมตามเกณฑ์ 5 ข้อ (ความคิดสร้างสรรค์, ระเบียบวิธี, ประโยชน์, คุณภาพบทความ, การนำเสนอและการตอบคำถาม ข้อละ 20 คะแนน รวม 100 คะแนน) โดยระบบจะแสดงรายชื่อประธานกรรมการและกรรมการร่วมในห้องประชุมนั้นๆ'
    },
    {
      q: 'หากส่งผลการประเมินแล้วต้องการแก้ไขคะแนน ต้องทำอย่างไร?',
      a: 'หากอยู่ในช่วงเวลาที่เปิดให้ประเมินและต้องการแก้ไขผลคะแนนที่ส่งไปแล้ว กรุณาติดต่อผู้ดูแลระบบ (Admin) หรือฝ่ายประสานงาน เพื่อขอเปิดสิทธิ์ให้แก้ไขข้อมูลในระบบ'
    },
    {
      q: 'กรณีไฟล์บทความเปิดไม่ได้หรือไฟล์ไม่สมบูรณ์?',
      a: 'หากพบปัญหาไฟล์ PDF หรือ Word ไม่สามารถเปิดได้ สามารถแจ้งฝ่ายประสานงานเพื่อตรวจสอบและอัปโหลดไฟล์ฉบับสมบูรณ์ให้ใหม่ได้ทันที'
    },
    {
      q: 'ต้องการเปลี่ยนรหัสผ่านหรือลืมรหัสผ่าน?',
      a: 'ท่านสามารถเปลี่ยนรหัสผ่านได้ที่เมนู "ความปลอดภัย" ในหน้าตั้งค่า หรือหากไม่สามารถเข้าสู่ระบบได้ สามารถแจ้งฝ่ายประสานงานเพื่อขอรับลิงก์ตั้งรหัสผ่านใหม่ทางอีเมล'
    },
  ];

  const handleToggleExpandAll = () => {
    setExpandAll(!expandAll);
    setOpenFaq(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <SubScreenHeader title="Help & Support" thaiTitle="ช่วยเหลือและคำแนะนำ" onBack={onBack} />
      <ScrollView
        style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }}
        contentContainerStyle={{ padding: 24, paddingTop: 16, paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Contact Info Card */}
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 32,
            padding: 24,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: '#F1F5F9',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.04,
            shadowRadius: 10,
            elevation: 2,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 20 }}>
            <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: '#ECFDF5', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#D1FAE5' }}>
              <Phone size={22} color="#5A9E3A" />
            </View>
            <View style={{ flex: 1 }}>
              <T.Title style={{ fontSize: 17, fontFamily: 'Sarabun_700Bold', color: '#0F172A', lineHeight: 24 }}>
                ติดต่อทีมงานและฝ่ายประสานงาน
              </T.Title>
              <T.Label style={{ fontSize: 12, color: '#94A3B8', marginTop: 2, fontFamily: 'Sarabun_500Medium' }}>
                Direct Support สำหรับคณะกรรมการ
              </T.Label>
            </View>
          </View>

          <View style={{ gap: 12 }}>
            <View style={{ backgroundColor: '#F8FAFC', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#F1F5F9', flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}>
              <Phone size={20} color="#5A9E3A" style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <T.Label style={{ fontSize: 11, color: '#94A3B8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, fontFamily: 'Sarabun_700Bold' }}>โทรศัพท์</T.Label>
                <T.Title style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 2, fontFamily: 'Sarabun_700Bold' }}>044-611221 ต่อ 6611, 6612</T.Title>
                <T.ThaiBody style={{ fontSize: 12, color: '#64748B', marginTop: 2, fontFamily: 'Sarabun_400Regular', lineHeight: 18 }}>โทรสาร: 044-611221-858</T.ThaiBody>
              </View>
            </View>

            <View style={{ backgroundColor: '#F8FAFC', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#F1F5F9', flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}>
              <Mail size={20} color="#5A9E3A" style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <T.Label style={{ fontSize: 11, color: '#94A3B8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, fontFamily: 'Sarabun_700Bold' }}>อีเมลประสานงาน</T.Label>
                <T.Title style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 2, fontFamily: 'Sarabun_700Bold' }}>comsci_bru@hotmail.com</T.Title>
                <T.ThaiBody style={{ fontSize: 12, color: '#64748B', marginTop: 2, fontFamily: 'Sarabun_400Regular', lineHeight: 18 }}>ติดต่อสอบถามทางอีเมล</T.ThaiBody>
              </View>
            </View>

            <View style={{ backgroundColor: '#F8FAFC', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#F1F5F9', flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}>
              <Clock size={20} color="#D97706" style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <T.Label style={{ fontSize: 11, color: '#94A3B8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, fontFamily: 'Sarabun_700Bold' }}>เวลาทำการ</T.Label>
                <T.Title style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 2, fontFamily: 'Sarabun_700Bold' }}>จันทร์ - ศุกร์ 08:30 - 16:30 น.</T.Title>
                <T.ThaiBody style={{ fontSize: 12, color: '#B45309', fontWeight: '600', marginTop: 2, fontFamily: 'Sarabun_500Medium', lineHeight: 18 }}>ปิดวันหยุดนักขัตฤกษ์</T.ThaiBody>
              </View>
            </View>

            <View style={{ backgroundColor: '#F8FAFC', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#F1F5F9', flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}>
              <Building2 size={20} color="#5A9E3A" style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <T.Label style={{ fontSize: 11, color: '#94A3B8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, fontFamily: 'Sarabun_700Bold' }}>สถานที่ติดต่อ</T.Label>
                <T.Title style={{ fontSize: 14, fontWeight: '700', color: '#0F172A', marginTop: 2, lineHeight: 22, fontFamily: 'Sarabun_700Bold' }}>มหาวิทยาลัยราชภัฏบุรีรัมย์ อาคาร 5 ชั้น 2 สาขาวิชาวิทยาการคอมพิวเตอร์</T.Title>
                <T.ThaiBody style={{ fontSize: 12, color: '#64748B', marginTop: 4, lineHeight: 20, fontFamily: 'Sarabun_400Regular' }}>439 ถนน จิระ ตำบลในเมือง อำเภอเมือง จังหวัดบุรีรัมย์ 31000</T.ThaiBody>
              </View>
            </View>
          </View>
        </View>

        {/* FAQ Section */}
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 32,
            padding: 24,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: '#F1F5F9',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.04,
            shadowRadius: 10,
            elevation: 2,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 }}>
              <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#DBEAFE' }}>
                <HelpCircle size={22} color="#3B82F6" />
              </View>
              <View style={{ flex: 1 }}>
                <T.Title style={{ fontSize: 17, fontFamily: 'Sarabun_700Bold', color: '#0F172A', lineHeight: 24 }}>
                  คำถามที่พบบ่อย (FAQ)
                </T.Title>
                <T.Label style={{ fontSize: 12, color: '#94A3B8', marginTop: 2, fontFamily: 'Sarabun_500Medium' }}>
                  คำแนะนำและวิธีแก้ปัญหาเบื้องต้น
                </T.Label>
              </View>
            </View>
            <TouchableOpacity 
              onPress={handleToggleExpandAll}
              className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200"
            >
              <T.Label style={{ color: '#475569', fontSize: 11, fontFamily: 'Sarabun_700Bold' }}>
                {expandAll ? 'ย่อทั้งหมด' : 'เปิดทั้งหมด'}
              </T.Label>
            </TouchableOpacity>
          </View>

          <View style={{ gap: 12 }}>
            {faqs.map((faq, idx) => {
              const isOpen = expandAll || openFaq === idx;
              return (
                <TouchableOpacity
                  key={idx}
                  activeOpacity={0.85}
                  onPress={() => {
                    if (expandAll) setExpandAll(false);
                    setOpenFaq(isOpen && !expandAll ? null : idx);
                  }}
                  style={{
                    padding: 16,
                    borderRadius: 20,
                    borderWidth: 1,
                    backgroundColor: isOpen ? '#ECFDF5' : '#F8FAFC',
                    borderColor: isOpen ? '#A7F3D0' : '#E2E8F0',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <T.Title style={{ fontSize: 14, fontWeight: '700', color: '#0F172A', flex: 1, lineHeight: 22, fontFamily: 'Sarabun_700Bold' }}>
                      {{ ...faq }.q}
                    </T.Title>
                    <ChevronDown size={18} color={isOpen ? '#5A9E3A' : '#94A3B8'} style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }} />
                  </View>
                  {isOpen && (
                    <T.ThaiBody style={{ fontSize: 13, color: '#1E293B', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#D1FAE5', lineHeight: 24, fontFamily: 'Sarabun_400Regular' }}>
                      {faq.a}
                    </T.ThaiBody>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const AboutTab = ({ onBack }: { onBack: () => void }) => {
  const [conferenceName, setConferenceName] = useState('BRICC Festival 2027');
  const [conferenceTheme, setConferenceTheme] = useState('The 10th Buriram Rajabhat Conference');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data } = await supabase.from('system_settings').select('config_json').single();
        if (data?.config_json?.conference?.name) {
          setConferenceName(data.config_json.conference.name);
        }
        if (data?.config_json?.conference?.theme || data?.config_json?.conference?.subtitle) {
          setConferenceTheme(data.config_json.conference.theme || data.config_json.conference.subtitle);
        }
      } catch (e) {}
    };
    loadSettings();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <SubScreenHeader title="About Application" thaiTitle="เกี่ยวกับแอปพลิเคชัน" onBack={onBack} />
      <ScrollView
        style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }}
        contentContainerStyle={{ padding: 24, paddingTop: 16, paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Brand Header Card */}
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 32,
            padding: 26,
            marginBottom: 20,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: '#F1F5F9',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.04,
            shadowRadius: 10,
            elevation: 2,
          }}
        >
          <View
            style={{
              width: 80,
              height: 80,
              borderRadius: 24,
              backgroundColor: '#ECFDF5',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
              borderWidth: 1,
              borderColor: '#D1FAE5',
              padding: 10,
            }}
          >
            <Image
              source={require('../../assets/bru-web-logo-en.png')}
              resizeMode="contain"
              style={{ width: '100%', height: '100%' }}
            />
          </View>
          <T.Headline style={{ fontSize: 20, fontFamily: 'Sarabun_700Bold', color: '#0F172A', textAlign: 'center', marginBottom: 4 }}>
            {conferenceName}
          </T.Headline>
          <T.ThaiBody style={{ fontSize: 13, color: '#5A9E3A', fontFamily: 'Sarabun_700Bold', textAlign: 'center', marginBottom: 12 }}>
            {conferenceTheme}
          </T.ThaiBody>

          <View
            style={{
              backgroundColor: '#F8FAFC',
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: '#E2E8F0',
            }}
          >
            <T.Label style={{ fontSize: 11, color: '#64748B', fontFamily: 'Sarabun_700Bold' }}>
              เวอร์ชัน 1.2.0 (Build 85)
            </T.Label>
          </View>
        </View>

        {/* 2. System Overview Card */}
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 32,
            padding: 24,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: '#F1F5F9',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.04,
            shadowRadius: 10,
            elevation: 2,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
                backgroundColor: '#EFF6FF',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Info size={20} color="#3B82F6" />
            </View>
            <T.Title style={{ fontSize: 17, fontFamily: 'Sarabun_700Bold', color: '#0F172A' }}>
              เกี่ยวกับระบบ
            </T.Title>
          </View>
          <T.ThaiBody
            style={{
              fontSize: 14,
              color: '#475569',
              lineHeight: 26,
              fontFamily: 'Sarabun_400Regular',
            }}
          >
            ระบบสารสนเทศสำหรับการบริหารจัดการและประเมินบทความวิจัย การประชุมวิชาการระดับชาติและนานาชาติ มหาวิทยาลัยราชภัฏบุรีรัมย์ พัฒนาขึ้นเพื่ออำนวยความสะดวกแก่ผู้ทรงคุณวุฒิในการประเมินบทความวิจัยได้อย่างรวดเร็ว โปร่งใส และมีประสิทธิภาพ
          </T.ThaiBody>
        </View>

        {/* 3. System Highlights Card */}
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 32,
            padding: 24,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: '#F1F5F9',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.04,
            shadowRadius: 10,
            elevation: 2,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
                backgroundColor: '#FEF3C7',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Zap size={20} color="#D97706" />
            </View>
            <T.Title style={{ fontSize: 17, fontFamily: 'Sarabun_700Bold', color: '#0F172A' }}>
              จุดเด่นของระบบ
            </T.Title>
          </View>

          <View style={{ gap: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}>
              <CheckCircle2 size={20} color="#5A9E3A" style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <T.Title style={{ fontSize: 15, fontFamily: 'Sarabun_700Bold', color: '#0F172A', marginBottom: 4 }}>
                  Double-Blind Peer Review
                </T.Title>
                <T.ThaiBody style={{ fontSize: 13, color: '#64748B', lineHeight: 22, fontFamily: 'Sarabun_400Regular' }}>
                  ปิดบังข้อมูลชื่อผู้แต่งและสังกัดเพื่อความเป็นกลางทางวิชาการ
                </T.ThaiBody>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}>
              <CheckCircle2 size={20} color="#5A9E3A" style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <T.Title style={{ fontSize: 15, fontFamily: 'Sarabun_700Bold', color: '#0F172A', marginBottom: 4 }}>
                  Real-time Scoring & Calculation
                </T.Title>
                <T.ThaiBody style={{ fontSize: 13, color: '#64748B', lineHeight: 22, fontFamily: 'Sarabun_400Regular' }}>
                  คำนวณและประมวลผลคะแนนตามเกณฑ์มาตรฐานอย่างแม่นยำ
                </T.ThaiBody>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}>
              <CheckCircle2 size={20} color="#5A9E3A" style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <T.Title style={{ fontSize: 15, fontFamily: 'Sarabun_700Bold', color: '#0F172A', marginBottom: 4 }}>
                  On-site Presentation Evaluation
                </T.Title>
                <T.ThaiBody style={{ fontSize: 13, color: '#64748B', lineHeight: 22, fontFamily: 'Sarabun_400Regular' }}>
                  รองรับการประเมินสดในห้องประชุม พร้อมตารางและข้อมูลคณะกรรมการ
                </T.ThaiBody>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}>
              <CheckCircle2 size={20} color="#5A9E3A" style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <T.Title style={{ fontSize: 15, fontFamily: 'Sarabun_700Bold', color: '#0F172A', marginBottom: 4 }}>
                  Cross-Platform Sync
                </T.Title>
                <T.ThaiBody style={{ fontSize: 13, color: '#64748B', lineHeight: 22, fontFamily: 'Sarabun_400Regular' }}>
                  เชื่อมโยงข้อมูลแบบไร้รอยต่อทั้งบน Web Application และ Mobile App
                </T.ThaiBody>
              </View>
            </View>
          </View>
        </View>

        {/* 4. Copyright Card */}
        <View
          style={{
            backgroundColor: '#F1F5F9',
            borderRadius: 24,
            padding: 22,
            borderWidth: 1,
            borderColor: '#E2E8F0',
            alignItems: 'center',
            marginBottom: 20,
          }}
        >
          <T.Title
            style={{
              fontSize: 13,
              fontFamily: 'Sarabun_700Bold',
              color: '#334155',
              textAlign: 'center',
              lineHeight: 22,
              marginBottom: 6,
            }}
          >
            สาขาวิชาวิทยาการคอมพิวเตอร์ และ สถาบันวิจัยและพัฒนา มหาวิทยาลัยราชภัฏบุรีรัมย์
          </T.Title>
          <T.Label
            style={{
              fontSize: 11,
              color: '#94A3B8',
              textAlign: 'center',
              fontFamily: 'Lato_700Bold',
              letterSpacing: 0.3,
            }}
          >
            Copyright © 2026-2027 Buriram Rajabhat University. All rights reserved.
          </T.Label>
        </View>
      </ScrollView>
    </View>
  );
};

