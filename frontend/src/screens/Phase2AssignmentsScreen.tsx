import React, { useState, useEffect } from 'react';
import { 
  View, Text, TouchableOpacity, ScrollView, Modal, ActivityIndicator, 
  ActionSheetIOS, Platform, Alert, useWindowDimensions 
} from 'react-native';
import { 
  ChevronLeft, ShieldCheck, Trophy, ChevronRight, Clock, 
  CheckCircle2, Edit3, AlertCircle, MapPin, Filter, ChevronDown, 
  Sparkles, Award, FileText, ArrowRight
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../contexts/AuthContext';
import { evaluatorService } from '../services/evaluatorService';
import { T } from '../components/Typography';
import { Colors, Typography } from '../theme/tokens';
import { AppHeader } from '../components/AppHeader';

export default function Phase2AssignmentsScreen() {
  const [showRankings, setShowRankings] = useState(false);
  const navigation = useNavigation<any>();
  const { session } = useAuth();

  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState('ทั้งหมด');
  const [filterPending, setFilterPending] = useState(false);

  const { height: windowHeight } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';

  useEffect(() => {
    if (!session?.user) return;
    loadPhase2Assignments();

    const unsubscribeFocus = navigation.addListener('focus', () => {
      loadPhase2Assignments();
    });

    const sub = evaluatorService.listenToAssignmentChanges(session.user.id, () => {
      loadPhase2Assignments();
    });

    return () => {
      unsubscribeFocus();
      sub.unsubscribe();
    };
  }, [session, navigation]);

  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadPhase2Assignments = async () => {
    try {
      if (!session?.user) return;
      const data = await evaluatorService.fetchPhase2Assignments(session.user.id);
      setAssignments(data || []);
      setFetchError(null);
    } catch (error: any) {
      console.error('Error fetching Phase 2 assignments', error);
      setFetchError(error?.message || String(error));
    } finally {
      setLoading(false);
    }
  };

  const uniqueRooms = ['ทั้งหมด', ...new Set(assignments.map(a => a.papers?.schedules?.[0]?.room_name).filter(Boolean))];

  const filteredAssignments = assignments.filter(a => {
    const roomMatch = selectedRoom === 'ทั้งหมด' || a.papers?.schedules?.[0]?.room_name === selectedRoom;
    const pendingMatch = !filterPending || a.isPending;
    return roomMatch && pendingMatch;
  });

  const pendingAssignments = assignments.filter((a) => a.isPending);
  const completedAssignments = assignments.filter((a) => !a.isPending).sort((a, b) => (b.phase2_total_score || 0) - (a.phase2_total_score || 0));
  const percentComplete = assignments.length > 0 ? Math.round((completedAssignments.length / assignments.length) * 100) : 0;

  const scheduleDate = assignments[0]?.papers?.schedules?.[0]?.start_time
    ? new Date(assignments[0].papers.schedules[0].start_time).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })
    : "17 ต.ค. 69";
  const roomsDisplay = uniqueRooms.filter(r => r !== 'ทั้งหมด').join(', ') || 'General Room';

  const toggleRoomFilter = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: uniqueRooms,
          cancelButtonIndex: 0,
          title: 'เลือกห้องประชุม'
        },
        (buttonIndex) => {
          if (buttonIndex !== undefined && buttonIndex >= 0) {
            setSelectedRoom(uniqueRooms[buttonIndex]);
          }
        }
      );
    } else {
      const currentIndex = uniqueRooms.indexOf(selectedRoom);
      const nextIndex = (currentIndex + 1) % uniqueRooms.length;
      setSelectedRoom(uniqueRooms[nextIndex]);
    }
  };

  return (
    <SafeAreaView 
      style={isWeb ? { height: windowHeight, backgroundColor: '#F8FAF8' } : { flex: 1, backgroundColor: '#F8FAF8' }} 
      edges={['top']}
    >
      {/* Rankings Modal */}
      <Modal visible={showRankings} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowRankings(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAF8' }}>
          {/* Modal Header */}
          <View className="px-5 py-4 bg-white border-b border-emerald-100/60 flex-row items-center justify-between">
            <TouchableOpacity 
              onPress={() => setShowRankings(false)} 
              className="w-10 h-10 rounded-2xl bg-slate-100 items-center justify-center"
              activeOpacity={0.7}
            >
              <ChevronLeft size={20} color="#475569" />
            </TouchableOpacity>
            <View className="items-center">
              <T.Headline className="text-slate-800 text-base font-bold">สรุปอันดับคะแนน</T.Headline>
              <T.Label className="text-emerald-600 text-[11px] tracking-wider uppercase">Live Pitching Leaderboard</T.Label>
            </View>
            <View className="w-10" />
          </View>

          <ScrollView 
            style={{ flex: 1 }} 
            contentContainerStyle={{ padding: 20, paddingBottom: 48 }} 
            showsVerticalScrollIndicator={false}
          >
            {/* Modal Banner */}
            <LinearGradient 
              colors={['#10B981', '#059669', '#047857']} 
              start={{ x: 0, y: 0 }} 
              end={{ x: 1, y: 1 }}
              className="rounded-3xl p-6 items-center mb-6 shadow-xl shadow-emerald-200"
            >
              <View className="w-16 h-16 bg-white/20 rounded-full items-center justify-center mb-3 backdrop-blur-md">
                <Trophy size={32} color="#FEF08A" />
              </View>
              <T.Display color="white" className="text-2xl font-bold mb-1">Leaderboard</T.Display>
              <T.Label color="white" className="text-center opacity-90 leading-5 text-xs">
                อันดับคะแนนบทความที่คุณประเมินในรอบนำเสนอ
              </T.Label>
            </LinearGradient>

            {/* List */}
            <View className="space-y-3">
              {completedAssignments.length === 0 ? (
                <View className="py-16 items-center justify-center bg-white rounded-3xl border border-dashed border-emerald-200 p-6">
                  <AlertCircle size={36} color="#A7F3D0" className="mb-3" />
                  <T.ThaiHeadline className="text-slate-500 font-medium">ยังไม่มีผลการประเมินที่เสร็จสมบูรณ์</T.ThaiHeadline>
                  <T.ThaiBody className="text-slate-400 text-xs mt-1 text-center">เริ่มประเมินบทความเพื่อดูการจัดอันดับ</T.ThaiBody>
                </View>
              ) : (
                completedAssignments.map((item, index) => {
                  const isTop3 = index < 3;
                  const rankBg = index === 0 ? '#FEF08A' : index === 1 ? '#E2E8F0' : index === 2 ? '#FED7AA' : '#F1F5F9';
                  const rankTextColor = index === 0 ? '#854D0E' : index === 1 ? '#475569' : index === 2 ? '#9A3412' : '#64748B';

                  return (
                    <View 
                      key={item.assignment_id} 
                      className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center gap-3.5 shadow-sm"
                    >
                      <View 
                        style={{ backgroundColor: rankBg, width: 38, height: 38, borderRadius: 19 }}
                        className="items-center justify-center"
                      >
                        <T.Display style={{ color: rankTextColor, fontSize: 15, fontFamily: 'Sarabun_700Bold' }}>
                          {index + 1}
                        </T.Display>
                      </View>
                      <View className="flex-1">
                        <T.ThaiHeadline 
                          className="text-slate-800 text-[14px] leading-snug font-bold" 
                          numberOfLines={1}
                        >
                          {item.papers?.title_th || 'Untitled Paper'}
                        </T.ThaiHeadline>
                        <T.Label className="text-[11px] text-slate-400 mt-0.5">
                          {item.papers?.paper_code}
                        </T.Label>
                      </View>
                      <View className="items-end bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100">
                        <T.Display className="text-lg text-emerald-700 font-bold" style={{ fontFamily: 'Sarabun_700Bold' }}>
                          {item.phase2_total_score || 0}
                        </T.Display>
                        <T.Label className="text-[9px] text-emerald-600 font-semibold -mt-1">คะแนน</T.Label>
                      </View>
                    </View>
                  );
                })
              )}

              {pendingAssignments.length > 0 && (
                <View className="mt-4 p-5 bg-emerald-50/60 rounded-2xl border border-dashed border-emerald-200 flex-row items-center gap-3.5">
                  <Clock size={22} color="#059669" />
                  <View className="flex-1">
                    <T.ThaiHeadline className="text-emerald-900 text-xs font-bold">
                      รอการประเมินอีก {pendingAssignments.length} บทความ
                    </T.ThaiHeadline>
                    <T.ThaiBody className="text-emerald-700/80 text-[11px] leading-tight">
                      อันดับจะถูกคำนวณใหม่เมื่อส่งผลประเมิน
                    </T.ThaiBody>
                  </View>
                </View>
              )}
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Main Header */}
      <AppHeader
        title="รายการบทความ"
        subtitle="PHASE 2 ASSIGNMENTS"
        leftAction={{
          icon: ChevronLeft,
          onPress: () => navigation.goBack()
        }}
      />

      <View className="flex-1">
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 130 }}
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
        >
          {/* 1. Reviewer Badge Strip */}
          <View className="flex-row items-center justify-between" style={{ marginBottom: 16 }}>
            <View className="flex-row items-center gap-1.5 bg-emerald-100/80 border border-emerald-200 px-3.5 py-1.5 rounded-full">
              <ShieldCheck size={13} color="#059669" />
              <T.Label className="text-emerald-800 text-[11px] font-bold tracking-wide uppercase">
                Phase 2 · Live Pitching
              </T.Label>
            </View>
            <View className="flex-row items-center gap-1.5 bg-white border border-slate-200/80 px-3.5 py-1.5 rounded-full shadow-xs">
              <Sparkles size={12} color="#10B981" />
              <T.Label className="text-slate-600 text-[11px] font-bold">
                {completedAssignments.length}/{assignments.length} เสร็จสิ้น
              </T.Label>
            </View>
          </View>

          {/* 2. Hero Card: Soft Light Green Gradient */}
          <Animated.View entering={FadeInDown.duration(600)} style={{ marginBottom: 22 }}>
            <LinearGradient
              colors={['#ECFDF5', '#D1FAE5', '#BBF7D0']}
              start={{ x: 0, y: 0 }} 
              end={{ x: 1, y: 1 }}
              className="rounded-3xl border border-emerald-200/80 shadow-sm relative overflow-hidden"
              style={{ padding: 22 }}
            >
              {/* Background ambient accents */}
              <View className="absolute -right-10 -top-10 w-32 h-32 bg-emerald-300/30 rounded-full blur-xl" />
              <View className="absolute -left-10 -bottom-10 w-28 h-28 bg-teal-200/40 rounded-full blur-xl" />

              {/* Header inside Hero */}
              <View className="flex-row items-center justify-between relative z-10" style={{ marginBottom: 16 }}>
                <View className="flex-row items-center gap-3">
                  <View className="w-11 h-11 bg-emerald-600 rounded-2xl items-center justify-center shadow-xs">
                    <Trophy size={20} color="#FFFFFF" />
                  </View>
                  <View>
                    <T.Headline className="text-emerald-950 text-base font-bold">ความคืบหน้ารอบที่ 2</T.Headline>
                    <T.Label className="text-emerald-700 text-[11px] mt-0.5">การตัดสินผลและคะแนนนำเสนอ</T.Label>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => setShowRankings(true)}
                  activeOpacity={0.8}
                  className="bg-white/90 border border-emerald-300/80 px-3.5 py-1.5 rounded-xl flex-row items-center gap-1 shadow-xs"
                >
                  <T.Label className="text-emerald-800 text-[11px] font-bold">ดูอันดับ</T.Label>
                  <ChevronRight size={13} color="#047857" />
                </TouchableOpacity>
              </View>

              {/* Progress Bar */}
              <View className="relative z-10" style={{ marginBottom: 16 }}>
                <View className="h-2.5 bg-emerald-200/70 rounded-full overflow-hidden">
                  <View 
                    style={{ width: `${percentComplete}%` }} 
                    className="h-full bg-emerald-600 rounded-full" 
                  />
                </View>
                <View className="flex-row justify-between items-center mt-2">
                  <T.Label className="text-emerald-800 text-[11px] font-medium">
                    ประเมินแล้ว {completedAssignments.length} จาก {assignments.length} บทความ
                  </T.Label>
                  <T.Label className="text-emerald-900 text-[12px] font-bold">
                    {percentComplete}%
                  </T.Label>
                </View>
              </View>

              {/* Schedule Info Box Inside Banner */}
              <View className="bg-white/90 rounded-2xl border border-emerald-200/70 flex-row items-center justify-between relative z-10" style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
                <View className="flex-row items-center gap-2">
                  <Clock size={15} color="#059669" />
                  <T.Label className="text-slate-700 text-xs font-semibold">{scheduleDate}</T.Label>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <MapPin size={14} color="#059669" />
                  <T.Label className="text-emerald-700 text-xs font-bold">{roomsDisplay}</T.Label>
                </View>
              </View>
            </LinearGradient>
          </Animated.View>

          {/* 3. Filter Bar (Clean & Separated) */}
          <View className="flex-row items-center gap-3" style={{ marginBottom: 24 }}>
            {/* Room Filter Button */}
            <TouchableOpacity
              onPress={toggleRoomFilter}
              activeOpacity={0.7}
              className="flex-1 bg-white px-4 py-3.5 rounded-2xl border border-slate-200/90 flex-row items-center justify-between shadow-xs"
            >
              <View className="flex-row items-center gap-2">
                <MapPin size={14} color="#059669" />
                <T.Label className="text-slate-700 text-xs font-semibold">ห้อง : {selectedRoom}</T.Label>
              </View>
              <ChevronDown size={14} color="#94A3B8" />
            </TouchableOpacity>

            {/* Pending / All Status Filter Button */}
            <TouchableOpacity
              onPress={() => setFilterPending(!filterPending)}
              activeOpacity={0.7}
              className={`px-4 py-3.5 rounded-2xl border flex-row items-center gap-1.5 shadow-xs ${
                filterPending 
                  ? 'bg-amber-50 border-amber-300' 
                  : 'bg-white border-slate-200/90'
              }`}
            >
              <Filter size={14} color={filterPending ? "#D97706" : "#64748B"} />
              <T.Label className={`text-xs font-bold ${filterPending ? 'text-amber-700' : 'text-slate-700'}`}>
                {filterPending ? 'รอประเมิน' : 'ทั้งหมด'}
              </T.Label>
            </TouchableOpacity>
          </View>

          {/* 4. Section Title */}
          <View className="flex-row items-center justify-between px-1" style={{ marginBottom: 14 }}>
            <T.Headline className="text-slate-800 text-sm font-bold tracking-tight">
              รายการบทความ ({filteredAssignments.length})
            </T.Headline>
            <T.Label className="text-slate-400 text-[11px]">
              แตะบทความเพื่อเข้าประเมิน
            </T.Label>
          </View>

          {/* 5. Assignment Cards List */}
          <View className="space-y-4">
            {loading ? (
              <View className="py-16 items-center justify-center">
                <ActivityIndicator color="#059669" size="large" />
                <T.Label className="text-slate-400 text-xs mt-3">กำลังโหลดข้อมูลบทความ...</T.Label>
              </View>
            ) : fetchError ? (
              <View className="py-12 items-center justify-center bg-red-50 rounded-3xl border border-red-200 p-6">
                <AlertCircle size={36} color="#EF4444" className="mb-2" />
                <T.ThaiHeadline className="text-red-600 text-center text-sm font-medium">{fetchError}</T.ThaiHeadline>
              </View>
            ) : filteredAssignments.length === 0 ? (
              <View className="py-14 items-center justify-center bg-white rounded-3xl border border-dashed border-slate-200 p-6">
                <AlertCircle size={36} color="#CBD5E1" className="mb-3" />
                <T.ThaiHeadline className="text-slate-500 text-sm font-bold">ไม่พบบทความตามเงื่อนไข</T.ThaiHeadline>
                <T.ThaiBody className="text-slate-400 text-xs mt-1 text-center">ลองเปลี่ยนการเลือกห้องหรือสถานะตัวกรอง</T.ThaiBody>
              </View>
            ) : (
              filteredAssignments.map((item, index) => {
                const isDone = !item.isPending;
                const schedule = item.papers?.schedules?.[0];
                const timeStr = schedule?.start_time 
                  ? new Date(schedule.start_time).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) 
                  : "09:00";
                
                const AssignmentCard = (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => {
                      const author = item.papers?.users;
                      const authorFullName = author ? [author.first_name_th, author.last_name_th].filter(Boolean).join(' ') : undefined;
                      navigation.navigate('ReviewPhase2', {
                        assignmentId: item.assignment_id,
                        paperId: item.papers?.paper_code,
                        title: item.papers?.title_th,
                        readOnly: isDone,
                        authorName: authorFullName || 'ไม่ระบุชื่อผู้นิพนธ์',
                        authorUni: author?.institution || 'ไม่ระบุสถาบัน'
                      });
                    }}
                    className={`bg-white rounded-[24px] p-5 border shadow-sm mb-3.5 relative overflow-hidden ${
                      isDone ? 'border-emerald-200/90' : 'border-slate-200'
                    }`}
                    style={{
                      shadowColor: '#0F172A',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.05,
                      shadowRadius: 8,
                      elevation: 2,
                    }}
                  >
                    {/* Top Metadata Strip */}
                    <View className="flex-row items-center justify-between mb-3.5">
                      <View className="flex-row items-center gap-2">
                        {/* Time Badge */}
                        <View className={`px-2.5 py-1 rounded-lg flex-row items-center gap-1 ${
                          isDone ? 'bg-emerald-50 border border-emerald-200' : 'bg-slate-100 border border-slate-200'
                        }`}>
                          <Clock size={11} color={isDone ? '#059669' : '#475569'} />
                          <T.Label className={`text-[11px] font-bold ${isDone ? 'text-emerald-700' : 'text-slate-700'}`}>
                            {timeStr} น.
                          </T.Label>
                        </View>

                        {/* Room / Track Badge */}
                        <View className="bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">
                          <T.Label className="text-slate-600 text-[10px] font-semibold">
                            {schedule?.room_name || item.papers?.track || 'General'}
                          </T.Label>
                        </View>
                      </View>

                      {/* Status Indicator */}
                      <View className={`px-3 py-1 rounded-full flex-row items-center gap-1 ${
                        isDone ? 'bg-emerald-500' : 'bg-amber-100 border border-amber-200'
                      }`}>
                        {isDone ? (
                          <>
                            <CheckCircle2 size={11} color="white" />
                            <T.Label className="text-white text-[10px] font-bold">ประเมินแล้ว</T.Label>
                          </>
                        ) : (
                          <>
                            <Edit3 size={11} color="#B45309" />
                            <T.Label className="text-amber-800 text-[10px] font-bold">รอประเมิน</T.Label>
                          </>
                        )}
                      </View>
                    </View>

                    {/* Paper Title with Room to Breathe */}
                    <View className="my-1">
                      <T.ThaiHeadline 
                        className="text-slate-900 text-[16px] font-bold leading-relaxed"
                        style={{ fontFamily: 'Sarabun_700Bold' }}
                        numberOfLines={2}
                      >
                        {item.papers?.title_th || 'Untitled Paper'}
                      </T.ThaiHeadline>
                    </View>

                    {/* Card Footer with Clear Separation */}
                    <View className="flex-row items-center justify-between pt-3.5 border-t border-slate-100 mt-2.5">
                      <View className="flex-row items-center gap-1.5 bg-slate-50 border border-slate-200/70 px-2.5 py-1 rounded-lg">
                        <FileText size={12} color="#64748B" />
                        <T.Label className="text-slate-600 text-[11px] font-semibold tracking-wide">
                          {item.papers?.paper_code || 'CODE'}
                        </T.Label>
                      </View>

                      <View className="flex-row items-center gap-2">
                        {isDone && item.phase2_total_score !== undefined && (
                          <View className="flex-row items-center gap-1 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-xl">
                            <T.Label className="text-[11px] text-emerald-600 font-medium">คะแนน :</T.Label>
                            <T.Headline className="text-[14px] text-emerald-700 font-bold">
                              {item.phase2_total_score}
                            </T.Headline>
                          </View>
                        )}
                        <View className="w-8 h-8 rounded-xl bg-slate-100 items-center justify-center">
                          <ArrowRight size={14} color="#475569" />
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                );

                if (isWeb) {
                  return <View key={item.assignment_id}>{AssignmentCard}</View>;
                }

                return (
                  <Animated.View key={item.assignment_id} entering={FadeInUp.delay(index * 60)}>
                    {AssignmentCard}
                  </Animated.View>
                );
              })
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}