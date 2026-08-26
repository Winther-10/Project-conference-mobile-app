import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, Alert, ActivityIndicator, ScrollView, Platform, Pressable } from 'react-native';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Lock, ChevronRight, CheckCircle2, Award, Menu, Bell, FileText, Clock, ListChecks, Flame, Zap, RefreshCw, Cast } from 'lucide-react-native';
import Animated, { FadeInDown, FadeInUp, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { useAuth } from '../contexts/AuthContext';
import { useNotificationCount } from '../contexts/NotificationContext';
import { evaluatorService } from '../services/evaluatorService';
import { T } from '../components/Typography';
import { Colors } from '../theme/tokens';
import { LinearGradient } from 'expo-linear-gradient';

export default function HubScreen() {
  const navigation = useNavigation<any>();
  const { profile, session, isLoading, canEvaluatePhase2 } = useAuth();
  const { unreadCount } = useNotificationCount();
  const [stats, setStats] = useState({ total: 0, completed: 0, pending: 0 });
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (session?.user?.id) {
      loadStats(session.user.id);
      const unsubscribe = navigation.addListener('focus', () => {
        loadStats(session.user.id);
      });
      return unsubscribe;
    }
  }, [session, navigation]);

  const loadStats = async (userId: string) => {
    try {
      const res = await evaluatorService.fetchDashboardStats(userId);
      if (res?.total) {
        setStats(res.total);
      }
    } catch (e) {
      console.error('Error fetching stats in HubScreen', e);
    } finally {
      setLoadingStats(false);
    }
  };

  const displayName = [
    profile?.title,
    profile?.first_name_th,
    profile?.last_name_th,
  ].filter(Boolean).join(' ') || session?.user?.email?.split('@')[0] || 'ผู้ประเมิน';

  const handlePhase2Press = () => {
    if (canEvaluatePhase2) {
      navigation.navigate('Phase2Assignments');
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.paper }} edges={['top']}>
      {/* App Bar */}
      <View className="bg-white pt-4 pb-4 px-6 shadow-sm border-b border-stone-100 flex-row justify-between items-center z-30">
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            onPress={() => navigation.dispatch(DrawerActions.toggleDrawer())}
            className="p-2 -ml-2 rounded-full"
          >
            <Menu size={24} color={Colors.stone500} />
          </TouchableOpacity>
          <View>
            <T.ThaiHeadline className="text-lg text-slate-800">ยินดีต้อนรับ {displayName}</T.ThaiHeadline>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate('Notifications')}
          className="w-10 h-10 rounded-full bg-stone-50 border border-stone-100 flex items-center justify-center relative"
        >
          <Bell size={20} color={Colors.stone500} />
          {unreadCount > 0 && (
            <View className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full" />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }} contentContainerStyle={{ padding: 24, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

        {isLoading ? (
          <View className="my-20 flex items-center justify-center">
            <ActivityIndicator size="large" color={Colors.accent} />
          </View>
        ) : (
          <Animated.View entering={FadeInDown.duration(600)} className="space-y-12">

            {/* ================================== */}
            {/* STATS OVERVIEW CARDS               */}
            {/* ================================== */}
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 24 }}>
              <View className="flex-1 bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
                <View className="flex-row items-center gap-1.5 mb-1.5">
                  <Clock size={14} color="#D97706" />
                  <T.Label className="text-[11px] font-bold uppercase tracking-wider text-amber-700">รอประเมิน</T.Label>
                </View>
                <T.Headline className="text-2xl font-black text-slate-800">
                  {loadingStats ? '—' : stats.pending}
                </T.Headline>
              </View>

              <View className="flex-1 bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
                <View className="flex-row items-center gap-1.5 mb-1.5">
                  <CheckCircle2 size={14} color="#16A34A" />
                  <T.Label className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">เสร็จแล้ว</T.Label>
                </View>
                <T.Headline className="text-2xl font-black text-slate-800">
                  {loadingStats ? '—' : stats.completed}
                </T.Headline>
              </View>

              <View className="flex-1 bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
                <View className="flex-row items-center gap-1.5 mb-1.5">
                  <ListChecks size={14} color="#5A9E3A" />
                  <T.Label className="text-[11px] font-bold uppercase tracking-wider text-green-700">ทั้งหมด</T.Label>
                </View>
                <T.Headline className="text-2xl font-black text-slate-800">
                  {loadingStats ? '—' : stats.total}
                </T.Headline>
              </View>
            </View>

            {/* ================================== */}
            {/* SELECT WORKFLOW SECTION            */}
            {/* ================================== */}
            <View>
              <T.Label className="text-[12px] text-slate-400 uppercase tracking-[3px] mb-6">ภารกิจการประเมิน (Assessment Tasks)</T.Label>

              {/* PHASE 1 CARD */}
              <Pressable onPress={() => navigation.navigate('Phase1Assignments')} className="mb-6">
                {({ pressed }) => (
                  <Animated.View
                    entering={FadeInUp.delay(90).duration(420)}
                    style={{ transform: [{ scale: pressed ? 0.985 : 1 }] }}
                  >
                    <LinearGradient
                      colors={[Colors.primary, Colors.accent]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      className="rounded-[32px] p-8 relative overflow-hidden shadow-lg shadow-green-200"
                      style={{
                        borderWidth: 1,
                        borderColor: Colors.primaryBorder,
                      }}
                    >
                      <View className="absolute -right-12 -top-12 w-56 h-56 bg-white/10 rounded-full" />
                      <View className="absolute -left-16 -bottom-20 w-72 h-72 bg-white/10 rounded-full" />

                      <View className="flex-row justify-between items-start relative z-10 mb-10">
                        <View className="flex-1 pr-6">
                          <T.Headline className="text-xl text-white mb-2">PHASE 1 : ABSTRACT TRIAGE</T.Headline>
                          <T.ThaiBody className="text-[14px] text-white/90 leading-relaxed">
                            พิจารณาความเหมาะสมเบื้องต้นและโครงสร้างทางเทคนิคของบทความ
                          </T.ThaiBody>
                        </View>
                        <Animated.View entering={ZoomIn.duration(320)} exiting={ZoomOut.duration(200)}>
                          <View className="w-14 h-14 bg-white/15 rounded-2xl flex items-center justify-center border border-white/20">
                            <CheckCircle2 size={28} color="white" />
                          </View>
                        </Animated.View>
                      </View>

                      <View
                        className="w-full px-6 py-4 rounded-2xl flex-row items-center justify-between relative z-10"
                        style={{
                          backgroundColor: 'rgba(255,255,255,0.92)',
                          borderWidth: 1,
                          borderColor: 'rgba(255,255,255,0.75)',
                        }}
                      >
                        <T.ThaiTitle style={{ color: Colors.ink }}>เข้าสู่รายการประเมิน</T.ThaiTitle>
                        <ChevronRight size={18} color={Colors.stone500} />
                      </View>
                    </LinearGradient>
                  </Animated.View>
                )}
              </Pressable>

              {/* PHASE 2 CARD */}
              {!canEvaluatePhase2 ? (
                <View className="bg-stone-50 rounded-[32px] p-8 relative overflow-hidden border border-stone-100 opacity-80">
                  <View className="flex-row justify-between items-start relative z-10 mb-6">
                    <View className="flex-1 pr-6">
                      <T.Headline className="text-2xl text-slate-400 mb-2">PHASE 2 : LIVE PITCHING</T.Headline>
                      <T.ThaiBody className="text-[16px] text-slate-400 leading-relaxed">การตัดสินบทความรอบ Final และการให้คะแนนการนำเสนอจริง</T.ThaiBody>
                    </View>
                    <View className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center border border-stone-100">
                      <Lock size={24} color={Colors.stone500} />
                    </View>
                  </View>
                  <View className="w-full bg-white rounded-2xl py-4 px-6 flex-row items-center justify-center border border-stone-100">
                    <T.Label className="text-[12px] tracking-widest text-stone-500 font-bold">รอการอนุญาตจากผู้ดูแลระบบ (LOCKED)</T.Label>
                  </View>
                </View>
              ) : (
                <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('Phase2Assignments')}>
                  <LinearGradient
                    colors={[Colors.primary, Colors.accent]}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                    className="rounded-[32px] p-8 relative overflow-hidden shadow-lg shadow-green-200"
                    style={{
                      borderWidth: 1,
                      borderColor: Colors.primaryBorder,
                    }}
                  >
                    <View className="absolute -right-12 -top-12 w-48 h-48 bg-white/10 rounded-full" />

                    <View className="flex-row justify-between items-start relative z-10 mb-10">
                      <View className="flex-1 pr-6">
                        <T.Headline className="text-2xl text-white mb-2">PHASE 2 : LIVE PITCHING</T.Headline>
                        <T.ThaiBody className="text-[14px] text-white/90 leading-relaxed">การตัดสินบทความรอบ Final และการให้คะแนนการนำเสนอจริง</T.ThaiBody>
                      </View>
                      <View className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center border border-white/20">
                        <Cast size={28} color="white" />
                      </View>
                    </View>

                    <View
                      className="w-full px-6 py-4 rounded-2xl flex-row items-center justify-between relative z-10"
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.92)',
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.75)',
                      }}
                    >
                      <T.ThaiTitle style={{ color: Colors.ink }}>เริ่มการประเมินรอบชิงชนะเลิศ</T.ThaiTitle>
                      <ChevronRight size={18} color={Colors.stone500} />
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </View>

            <View className="h-px bg-slate-100 w-full" />

          </Animated.View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}
