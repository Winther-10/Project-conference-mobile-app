import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, ActionSheetIOS, Platform, Alert, Modal, useWindowDimensions } from 'react-native';
import { ChevronLeft, Calendar, Edit, BookOpen, AlertCircle, ChevronRight, CheckCircle2, ShieldCheck, Clock } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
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
      const sorted = (data || []).slice().sort((a: any, b: any) => {
        const aDone = a.status === 'completed';
        const bDone = b.status === 'completed';
        if (!aDone && bDone) return -1;
        if (aDone && !bDone) return 1;
        const dateA = a.deadline ? new Date(a.deadline).getTime() : Infinity;
        const dateB = b.deadline ? new Date(b.deadline).getTime() : Infinity;
        return dateA - dateB;
      });
      setAssignments(sorted);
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
          className="flex-1"
          contentContainerStyle={{ padding: 24, paddingBottom: 140 }}
          showsVerticalScrollIndicator={isWeb}
          style={{ flex: 1, backgroundColor: '#F8FAFC' }}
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
                      navigation.navigate('ReviewPhase1', {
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
                      className="bg-white rounded-[32px] border border-slate-100 shadow-sm shadow-slate-200/50 relative overflow-hidden"
                    >
                      <View className="p-6">
                        {/* Header Badges */}
                        <View className="flex-row justify-between items-center mb-4 flex-wrap gap-2">
                          <View className="flex-row items-center gap-2 flex-wrap flex-1 min-w-0">
                            <View className="px-3 py-1 bg-slate-100 border border-slate-200/80 rounded-full shrink-0">
                              <T.Label className="text-[11px] text-slate-700 font-bold uppercase" style={{ fontFamily: 'Sarabun_700Bold' }}>
                                {item.papers?.paper_code || 'Unknown'}
                              </T.Label>
                            </View>
                            <View className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-full flex-row items-center gap-1 shrink-0">
                              <ShieldCheck size={11} color="#059669" />
                              <T.Label className="text-[10px] text-emerald-700 font-bold" style={{ fontFamily: 'Sarabun_700Bold' }}>
                                Double-Blind
                              </T.Label>
                            </View>
                          </View>
                          
                          {/* Status Badge */}
                          <View className={`px-3 py-1 rounded-full flex-row items-center gap-1 shrink-0 ${
                            item.status === 'completed' ? 'bg-emerald-500' : 'bg-amber-100 border border-amber-200'
                          }`}>
                            {item.status === 'completed' ? (
                              <>
                                <CheckCircle2 size={11} color="white" />
                                <T.Label className="text-white text-[10px] font-bold" style={{ fontFamily: 'Sarabun_700Bold' }}>
                                  ประเมินแล้ว
                                </T.Label>
                              </>
                            ) : (
                              <>
                                <Clock size={11} color="#B45309" />
                                <T.Label className="text-amber-800 text-[10px] font-bold" style={{ fontFamily: 'Sarabun_700Bold' }}>
                                  รอประเมิน
                                </T.Label>
                              </>
                            )}
                          </View>
                        </View>

                        <T.Headline className="text-lg tracking-tight leading-snug mb-4 text-slate-800" style={{ fontFamily: 'Sarabun_700Bold' }}>
                          {item.papers?.title_th || 'ไม่ระบุชื่อบทความ'}
                        </T.Headline>

                        <View className="flex-row items-center gap-5 mb-6 flex-wrap">
                          <View className="flex-row items-center gap-1.5">
                            <View className="w-6 h-6 rounded-lg bg-slate-50 items-center justify-center border border-slate-100">
                              <Calendar size={12} color="#94A3B8" />
                            </View>
                            <T.Label className="text-[11px] text-slate-500 font-semibold" style={{ fontFamily: 'Sarabun_600SemiBold' }}>
                              {formatDate(item.deadline)}
                            </T.Label>
                          </View>
                          <View className="flex-row items-center gap-1.5 flex-1 min-w-0 max-w-[220px]">
                            <View className="w-6 h-6 rounded-lg bg-slate-50 items-center justify-center border border-slate-100 shrink-0">
                              <BookOpen size={12} color="#94A3B8" />
                            </View>
                            <T.Label className="text-[11px] text-slate-500 font-semibold flex-1 min-w-0" numberOfLines={1} style={{ fontFamily: 'Sarabun_600SemiBold' }}>
                              {item.papers?.track || 'General'}
                            </T.Label>
                          </View>
                        </View>

                        <View
                          className={`w-full py-4 rounded-[20px] flex-row justify-center items-center gap-2.5 ${
                            item.status === 'completed' ? 'bg-emerald-50 border border-emerald-200' : 'bg-[#5A9E3A] shadow-md shadow-green-200'
                          }`}
                        >
                          {item.status === 'completed' ? (
                            <>
                              <BookOpen size={16} color="#059669" />
                              <T.Label className="text-xs font-bold text-emerald-700 uppercase tracking-wider" style={{ fontFamily: 'Sarabun_700Bold' }}>
                                ดูรายละเอียดผลการประเมิน
                              </T.Label>
                            </>
                          ) : (
                            <>
                              <Edit size={16} color="white" />
                              <T.Label className="text-xs font-bold text-white uppercase tracking-wider" style={{ fontFamily: 'Sarabun_700Bold' }}>
                                เข้าสู่การประเมินบทความ
                              </T.Label>
                            </>
                          )}
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                );

                return (
                  <View key={item.assignment_id} className="mb-6">
                    {AssignmentCard}
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}