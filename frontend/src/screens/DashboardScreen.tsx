import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, ScrollView, ActivityIndicator, Image, Platform } from 'react-native';
import { Menu, Bell, FileText, Clock, CheckCircle2, Flame, Zap, RefreshCw, ChevronRight, User, BookOpen, History } from 'lucide-react-native';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInRight, ZoomIn } from 'react-native-reanimated';
import { useAuth } from '../contexts/AuthContext';
import { evaluatorService } from '../services/evaluatorService';
import { T } from '../components/Typography';
import { Colors } from '../theme/tokens';
import { LinearGradient } from 'expo-linear-gradient';
import { useNotificationCount } from '../contexts/NotificationContext';

export default function DashboardScreen() {
  const navigation = useNavigation<any>();
  const { profile, session, isLoading: authLoading } = useAuth();
  const { unreadCount } = useNotificationCount();

  const [stats, setStats] = useState({ total: 0, completed: 0, pending: 0 });
  const [recentTask, setRecentTask] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (session?.user) {
      loadDashboardData(session.user.id);

      // Refresh dashboard data when screen is focused (e.g. navigated back)
      const unsubscribeFocus = navigation.addListener('focus', () => {
        loadDashboardData(session.user.id);
      });

      const sub = evaluatorService.listenToAssignmentChanges(session.user.id, () => {
        loadDashboardData(session.user.id);
      });
      return () => {
        unsubscribeFocus();
        sub.unsubscribe();
      };
    } else {
      setLoading(false);
    }
  }, [session, navigation]);

  const loadDashboardData = async (userId: string) => {
    try {
      const summary = await evaluatorService.fetchDashboardStats(userId);
      setStats(summary.total);

      const pendingList = await evaluatorService.fetchPendingPhase1(userId);
      if (pendingList && pendingList.length > 0) {
        setRecentTask(pendingList[0]);
      } else {
        setRecentTask(null);
      }
    } catch (error) {
      console.error('Error loading dashboard data', error);
    } finally {
      setLoading(false);
    }
  };

  const userName = profile?.name || session?.user?.email || 'กรรมการประเมิน (Reviewer)';

  if (authLoading || loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'white' }}>
        <ActivityIndicator size="large" color="#A2CB8B" />
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F6FBF3' }} edges={['top']}>
      {/* Premium Header */}
      <View className="bg-white/80 pt-6 pb-6 px-10 border-b border-green-50 flex-row items-center justify-between z-30 shadow-sm backdrop-blur-md">
        <TouchableOpacity onPress={() => navigation.dispatch(DrawerActions.openDrawer())} className="p-3 bg-green-50 rounded-2xl">
            <Menu size={20} color="#5A9E3A" />
        </TouchableOpacity>
        <View className="flex-1 items-center px-4">
            <T.Headline className="text-slate-800 text-lg">แดชบอร์ด</T.Headline>
            <T.Label color="#A2CB8B" className="mt-0.5 font-bold tracking-widest">EVALUATOR HUB</T.Label>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Notifications')} className="p-3 bg-green-50 rounded-2xl relative">
            <Bell size={20} color="#5A9E3A" />
            {unreadCount > 0 && (
              <View className="absolute top-3 right-3 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white" />
            )}
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 32, paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
        style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }}
      >
        {/* Hero Banner - Lavender Gradient */}
        <Animated.View entering={FadeInDown.duration(1000)}>
            <LinearGradient 
                colors={['#A2CB8B', '#C7EABB']} 
                start={{x: 0, y: 0}} 
                end={{x: 1, y: 1}}
                className="rounded-[56px] p-12 mb-10 shadow-2xl shadow-green-200 relative overflow-hidden"
            >
                {/* Decorative Elements */}
                <View className="absolute -top-16 -right-16 w-64 h-64 bg-white/10 rounded-full" />
                <View className="absolute -bottom-12 -left-12 w-48 h-48 bg-green-400/10 rounded-full" />
                
                <View className="items-center mb-8">
                    <View className="w-24 h-24 bg-white/20 rounded-[44px] items-center justify-center border-4 border-white/30 mb-5 shadow-inner">
                        <User size={44} color="white" />
                    </View>
                    <T.Label color="white" className="font-bold tracking-[2px] opacity-80 uppercase">Reviewer Portal</T.Label>
                </View>

                <T.Display color="white" className="mb-4 text-center text-3xl leading-tight font-bold">{userName}</T.Display>
                <T.Body color="white" className="text-center opacity-90 mb-10 leading-relaxed font-medium">
                  ระบบประเมินบทความวิชาการ BRICC Festival 2026{"\n"}มหกรรมวิชาการระดับนานาชาติ
                </T.Body>

                <View className="flex-row gap-4 justify-center">
                    <View className="bg-white/10 px-8 py-4 rounded-2xl border border-white/20">
                        <T.Label color="white" className="font-bold">BRICC 2026</T.Label>
                    </View>
                    <View className="bg-white px-8 py-4 rounded-2xl shadow-xl shadow-green-800/20">
                        <T.Label color="#5A9E3A" className="font-black">VERIFIED</T.Label>
                    </View>
                </View>
            </LinearGradient>
        </Animated.View>

        {/* Section Header */}
        <View className="items-center mb-10 mt-4">
            <T.Label color="#94A3B8">Performance Summary</T.Label>
        </View>

        {/* Stats Grid - Lavender Tinted */}
        <View className="flex-row gap-5 mb-10">
            <StatCard 
                label="TOTAL" 
                value={stats.total} 
                icon={FileText} 
                color="#A2CB8B" 
                index={0}
                onPress={() => navigation.navigate('Phase1Assignments')}
            />
            <StatCard 
                label="PENDING" 
                value={stats.pending} 
                icon={Clock} 
                color="#C7EABB" 
                index={1}
                onPress={() => navigation.navigate('Phase1Assignments')}
            />
            <StatCard 
                label="DONE" 
                value={stats.completed} 
                icon={CheckCircle2} 
                color="#10B981" 
                index={2}
                onPress={() => navigation.navigate('HistoryStack')}
            />
        </View>

        {/* Urgent Task Card */}
        {recentTask && (
            <Animated.View entering={FadeInDown.delay(400).duration(800)} className="mb-12">
                <T.Label color="#94A3B8" className="mb-6 ml-2">Priority Assignment</T.Label>
                <TouchableOpacity 
                    onPress={() => navigation.navigate('ReviewPhase1', { paperId: recentTask.papers.paper_code, assignmentId: recentTask.assignment_id, title: recentTask.papers.title_th })}
                    activeOpacity={0.9}
                    className="bg-white border border-slate-100 rounded-[48px] p-10 shadow-2xl shadow-slate-100 overflow-hidden"
                >
                    <View className="flex-row items-center gap-4 mb-8">
                        <View className="bg-rose-50 px-5 py-2 rounded-2xl border border-rose-100 flex-row items-center gap-2">
                            <Flame size={16} color="#E11D48" />
                            <T.Label color="#E11D48">URGENT</T.Label>
                        </View>
                        <T.Label color="#94A3B8">{recentTask.papers.paper_code}</T.Label>
                    </View>
                    
                    <T.Display className="text-slate-800 mb-8 leading-snug">{recentTask.papers.title_th}</T.Display>
                    
                    <View className="h-px bg-slate-50 w-full mb-10" />
                    
                    <View className="flex-row items-center justify-between">
                        <T.Label color="#94A3B8">Phase 1 Evaluation</T.Label>
                        <View className="px-8 py-4 rounded-[24px] flex-row items-center gap-2 shadow-lg shadow-green-200" style={{ backgroundColor: '#5A9E3A' }}>
                            <T.Label color="white">START NOW</T.Label>
                            <ChevronRight size={18} color="white" />
                        </View>
                    </View>
                </TouchableOpacity>
            </Animated.View>
        )}

        {/* Quick Actions - Lavender Style */}
        <View className="mb-10">
            <T.Label color="#A2CB8B" className="mb-6 ml-4 font-bold uppercase tracking-widest">Quick Actions</T.Label>
            <View className="bg-white rounded-[44px] border border-green-50 shadow-2xl shadow-green-100 overflow-hidden">
                <ActionItem 
                    icon={BookOpen} 
                    title="งานประเมิน Phase 1" 
                    desc="คัดกรองความเหมาะสมเบื้องต้น" 
                    color="#A2CB8B"
                    onPress={() => navigation.navigate('Phase1Assignments')}
                    showBorder
                />
                <ActionItem 
                    icon={Zap} 
                    title="งานประเมิน Phase 2" 
                    desc="การตัดสินรอบชิงชนะเลิศ" 
                    color="#5A9E3A"
                    onPress={() => navigation.navigate('Phase2Assignments')}
                    showBorder
                />
                <ActionItem 
                    icon={History} 
                    title="ประวัติการประเมิน" 
                    desc="ตรวจสอบรายการที่เสร็จสิ้น" 
                    color="#10B981"
                    onPress={() => navigation.navigate('HistoryStack')}
                />
            </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const StatCard = ({ label, value, icon: Icon, color, index, onPress }: any) => (
    <Animated.View entering={ZoomIn.delay(200 + index * 100).duration(800)} className="flex-1">
        <TouchableOpacity 
            onPress={onPress}
            activeOpacity={0.8}
            className="bg-white border border-green-50 p-6 rounded-[36px] items-center shadow-xl shadow-green-100/50"
        >
            <View className="w-14 h-14 rounded-3xl items-center justify-center mb-4" style={{ backgroundColor: `${color}15` }}>
                <Icon size={26} color={color} />
            </View>
            <T.Display className="text-slate-800 mb-1 text-2xl font-bold">{value}</T.Display>
            <T.Label color="#A2CB8B" className="font-bold">{label}</T.Label>
        </TouchableOpacity>
    </Animated.View>
);

const ActionItem = ({ icon: Icon, title, desc, color, onPress, showBorder }: any) => (
    <TouchableOpacity 
        onPress={onPress}
        activeOpacity={0.7}
        className={`p-7 flex-row items-center gap-5 ${showBorder ? 'border-b border-slate-50' : ''}`}
    >
        <View className="w-14 h-14 rounded-2xl items-center justify-center shadow-sm" style={{ backgroundColor: `${color}15` }}>
            <Icon size={28} color={color} />
        </View>
        <View className="flex-1">
            <T.Headline className="text-slate-800">{title}</T.Headline>
            <T.Label color="#94A3B8" className="mt-1">{desc}</T.Label>
        </View>
        <ChevronRight size={18} color="#CBD5E1" />
    </TouchableOpacity>
);
