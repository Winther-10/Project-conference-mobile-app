import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, ActionSheetIOS, Platform, Alert, Modal, useWindowDimensions } from 'react-native';
import { ChevronLeft, Calendar, Edit, BookOpen, AlertCircle, ChevronRight, CheckCircle2, ShieldCheck } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Pressable } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { evaluatorService } from '../services/evaluatorService';
import { AppHeader } from '../components/AppHeader';
import { T } from '../components/Typography';
import { Colors } from '../theme/tokens';

export default function Phase1AssignmentsScreen() {
  const navigation = useNavigation<any>();
  const { session } = useAuth();
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const universityLogo = require('../../assets/bru-web-logo-en.png');

  // 💡 ดึงความสูงหน้าต่างเบราว์เซอร์ และตรวจสอบแพลตฟอร์ม
  const { height: windowHeight } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';

  useEffect(() => {
    if (!session?.user) return;

    loadAssignments();

    // Refresh assignments when screen is focused (e.g. navigated back)
    const unsubscribeFocus = navigation.addListener('focus', () => {
      loadAssignments();
    });

    // Listen to real-time changes using the exact channel pattern required
    const sub = evaluatorService.listenToAssignmentChanges(session.user.id, (payload) => {
      loadAssignments();
    });

    return () => {
      unsubscribeFocus();
      sub.unsubscribe();
    };
  }, [session, navigation]);

  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadAssignments = async () => {
    try {
      if (!session?.user) return;
      const data = await evaluatorService.fetchPhase1Assignments(session.user.id);
      setAssignments(data || []);
      setFetchError(null);
    } catch (error: any) {
      console.error('Error fetching Phase 1 assignments', error);
      setFetchError(error?.message || String(error));
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (isoString: string) => {
    if (!isoString) return 'TBD';
    const date = new Date(isoString);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).toUpperCase();
  };

  return (
    <SafeAreaView 
      // 💡 บังคับล็อกความสูงเฉพาะบนเว็บ เพื่อแก้ปัญหา Scroll บนเบราว์เซอร์
      style={isWeb ? { height: windowHeight, backgroundColor: '#F8FAFC' } : { flex: 1, backgroundColor: '#F8FAFC' }} 
      edges={['top']}
    >
      <AppHeader
        title="รายการบทความ"
        subtitle="PHASE 1 ASSIGNMENTS"
        leftAction={{
          icon: ChevronLeft,
          onPress: () => navigation.goBack()
        }}
      />

      {/* 💡 ถอด overflow: 'hidden' เปลี่ยนเป็น flex: 1 */}
      <View style={{ flex: 1 }}>
        <ScrollView
          className="flex-1 bg-white"
          contentContainerStyle={{ padding: 24, paddingBottom: 120 }}
          showsVerticalScrollIndicator={isWeb}
          // 💡 ถอด overflowY: 'auto' เปลี่ยนเป็น style={ {flex: 1} }
          style={{ flex: 1 }}
        >
          <View className="mb-10 items-center">
            <T.Headline className="text-2xl tracking-tight mb-2 text-slate-800" style={{ fontFamily: 'Sarabun_700Bold' }}>งานที่ได้รับมอบหมาย</T.Headline>
            <View className="h-1 w-12 bg-green-400 rounded-full mb-3" />
            <T.Body className="text-xs text-slate-400 text-center leading-5 px-6" style={{ fontFamily: 'Sarabun_400Regular' }}>
              กรุณาตรวจสอบและประเมินคุณภาพของบทความตามหลักเกณฑ์ที่กำหนด
            </T.Body>
          </View>

          {loading ? (
            <View className="mt-20 items-center justify-center">
              <ActivityIndicator size="large" color="#A2CB8B" />
            </View>
          ) : fetchError ? (
            <View className="mt-20 items-center justify-center bg-red-50 p-8 rounded-[48px] border-2 border-dashed border-red-200">
              <Text className="text-red-600 font-bold text-center">{fetchError}</Text>
            </View>
          ) : assignments.length === 0 ? (
            <View className="mt-20 items-center justify-center bg-slate-50 p-12 rounded-[48px] border-2 border-dashed border-slate-100">
              <View className="w-20 h-20 bg-white rounded-full items-center justify-center mb-6 shadow-sm">
                <AlertCircle size={36} color="#C7EABB" />
              </View>
              <T.Title className="text-slate-800 text-base font-bold text-center" style={{ fontFamily: 'Sarabun_700Bold' }}>ยังไม่มีรายการรอประเมิน</T.Title>
              <T.Body className="text-slate-400 text-xs mt-2 text-center" style={{ fontFamily: 'Sarabun_400Regular' }}>คุณได้ประเมินงานในเฟส 1 ครบถ้วนแล้ว</T.Body>
            </View>
          ) : (
            <View className="space-y-6">
              {assignments.map((item, index) => {
                // 💡 แยกคอมโพเนนต์ Card เนื้อหาออกมา เพื่อไม่ให้ผูกกับ Animated.View ตลอดเวลา
                const AssignmentCard = (
                  <TouchableOpacity
                    onPress={() => {
                      const isDone = item.status === 'completed';
                      navigation.push('ReviewPhase1', {
                        assignmentId: item.assignment_id,
                        paperId: item.papers?.paper_code,
                        title: item.papers?.title_th,
                        pdfUrl: item.papers?.pdf_url || item.papers?.file_url,
                        docxUrl: item.papers?.docx_url,
                        readOnly: isDone,
                        authorName: [item.papers?.users?.first_name_th, item.papers?.users?.last_name_th]
                          .filter(Boolean).join(' ') || 'ไม่ระบุชื่อผู้นิพนธ์',
                        authorUni: item.papers?.users?.institution || 'ไม่ระบุสถาบัน'
                      });
                    }}
                    activeOpacity={0.95}
                  >
                    <View
                      className="bg-white rounded-[40px] border border-slate-100 shadow-2xl shadow-slate-200/50 relative overflow-hidden"
                    >
                      <View className="absolute -right-20 -top-20 w-40 h-40 bg-green-50/50 rounded-full blur-3xl" />
                      <View className="p-8">
                        <View className="flex-row justify-between items-center mb-6">
                          <View className="flex-row items-center gap-2">
                            <View className="px-4 py-1.5 bg-slate-50 border border-slate-100 rounded-full">
                              <Text className="text-[10px] text-slate-600 font-bold uppercase tracking-widest" style={{ fontFamily: 'Sarabun_700Bold' }}>{item.papers?.paper_code || 'Unknown'}</Text>
                            </View>
                            <View className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-full flex-row items-center gap-1">
                              <ShieldCheck size={11} color="#059669" />
                              <Text className="text-[9px] text-emerald-700 font-bold" style={{ fontFamily: 'Sarabun_700Bold' }}>Double-Blind</Text>
                            </View>
                          </View>
                          <View className={`px-4 py-1.5 rounded-full border ${item.status === 'completed' ? 'bg-emerald-50 border-emerald-100' : 'bg-amber-50 border-amber-100'}`}>
                            <Text className={`text-[9px] font-bold tracking-widest uppercase ${item.status === 'completed' ? 'text-emerald-600' : 'text-amber-600'}`} style={{ fontFamily: 'Sarabun_700Bold' }}>{item.status}</Text>
                          </View>
                        </View>
                        <T.Headline className="text-xl tracking-tight leading-tight mb-6 text-slate-800" style={{ fontFamily: 'Sarabun_700Bold' }}>
                          {item.papers?.title_th || 'ไม่ระบุชื่อบทความ'}
                        </T.Headline>
                        <View className="flex-row items-center gap-6 mb-8">
                          <View className="flex-row items-center gap-2">
                            <View className="w-6 h-6 rounded-lg bg-slate-50 items-center justify-center">
                              <Calendar size={12} color="#94A3B8" />
                            </View>
                            <Text className="text-[10px] text-slate-400 font-bold" style={{ fontFamily: 'Sarabun_700Bold' }}>{formatDate(item.deadline)}</Text>
                          </View>
                          <View className="flex-row items-center gap-2">
                            <View className="w-6 h-6 rounded-lg bg-slate-50 items-center justify-center">
                              <BookOpen size={12} color="#94A3B8" />
                            </View>
                            <Text className="text-[10px] text-slate-400 font-bold" style={{ fontFamily: 'Sarabun_700Bold' }}>{item.papers?.track || 'General'}</Text>
                          </View>
                        </View>
                        <View
                          className={`w-full py-5 rounded-[24px] flex-row justify-center items-center gap-3 ${item.status === 'completed' ? 'bg-emerald-50 border border-emerald-100' : 'shadow-lg shadow-green-200'}`}
                          style={item.status === 'completed' ? {} : { backgroundColor: Colors.accent }}
                        >
                          {item.status === 'completed' ? (
                            <>
                              <BookOpen size={16} color="#059669" />
                              <T.Label className="text-[11px] font-bold text-emerald-600 uppercase tracking-widest" style={{ fontFamily: 'Sarabun_700Bold' }}>ดูรายละเอียด</T.Label>
                            </>
                          ) : (
                            <>
                              <Edit size={16} color="white" />
                              <T.Label className="text-[11px] font-bold text-white uppercase tracking-widest" style={{ fontFamily: 'Sarabun_700Bold' }}>ประเมินบทความนี้</T.Label>
                            </>
                          )}
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                );

                // 💡 ถ้ารันบนเว็บ ให้เรนเดอร์เป็น View ธรรมดา
                if (isWeb) {
                  return (
                    <View key={item.assignment_id} className="mb-8">
                      {AssignmentCard}
                    </View>
                  );
                }

                // 💡 ถ้าเป็นมือถือ ให้เล่นแอนิเมชันตอนเปิดหน้าจอได้ตามปกติ
                return (
                  <Animated.View
                    key={item.assignment_id}
                    entering={FadeInDown.delay(200 + index * 100).duration(600)}
                    className="mb-8"
                  >
                    {AssignmentCard}
                  </Animated.View>
                );
              })}
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}