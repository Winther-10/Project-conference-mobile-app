import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, KeyboardAvoidingView, Platform, Alert, ActivityIndicator, Keyboard, Modal, Linking, useWindowDimensions } from 'react-native';
import { ChevronLeft, FileText, Award, MessageSquare, Send, X, Cast, Video, Trophy, Users, Star, CheckCircle2, User, Clock, MapPin, AlertCircle, Download, BookOpen } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { evaluatorService, StarRatings } from '../services/evaluatorService';
import { T } from '../components/Typography';
import { Colors } from '../theme/tokens';
import { LinearGradient } from 'expo-linear-gradient';
import { AppHeader } from '../components/AppHeader';

export default function ReviewPhase2Screen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const {
    assignmentId,
    paperId = 'N/A',
    title = 'Untitled Presentation',
    readOnly = false,
    authorName,
    authorUni,
    openPdf = false,
  } = (route.params || {}) as any;

  const [criteriaList, setCriteriaList] = useState<Array<{ id: string; key: string; label: string; max: number; desc: string }>>([
    { id: 'creativity', key: 'creativity', label: '1. ความคิดสร้างสรรค์', max: 20, desc: '' },
    { id: 'methodology', key: 'methodology', label: '2. วิธีดำเนินการวิจัย', max: 20, desc: '' },
    { id: 'usefulness', key: 'usefulness', label: '3. ประโยชน์ที่ได้รับ', max: 20, desc: '' },
    { id: 'paper', key: 'paper', label: '4. คุณภาพบทความวิจัย', max: 20, desc: '' },
    { id: 'presentation', key: 'presentation', label: '5. การนำเสนอ/ตอบคำถาม', max: 20, desc: '' },
  ]);

  const [scores, setScores] = useState<{ [key: string]: string }>({});
  const [comments, setComments] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDownloadingWord, setIsDownloadingWord] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [assignmentData, setAssignmentData] = useState<any>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [docxUrl, setDocxUrl] = useState<string | null>(null);
  const [docView, setDocView] = useState<'pdf' | 'word'>('pdf');

  // 💡 ดึงความสูงหน้าต่างเบราว์เซอร์ และตรวจสอบแพลตฟอร์ม
  const { height: windowHeight } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';

  const showAlert = (title: string, message: string) => {
    if (isWeb) {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  useEffect(() => {
    if (assignmentId) {
      loadExistingEvaluation();
    }
  }, [assignmentId]);

  const loadExistingEvaluation = async () => {
    try {
      // 1. Fetch dynamic criteria from system_settings
      const critConfig = await evaluatorService.fetchEvaluationCriteria();
      let currentCriteria = criteriaList;
      if (critConfig?.phase2 && critConfig.phase2.length > 0) {
        currentCriteria = critConfig.phase2.map((c, idx) => ({
          id: c.id || c.key || `crit_${idx + 1}`,
          key: c.key || c.id || `crit_${idx + 1}`,
          label: `${idx + 1}. ${c.label}`,
          max: c.max_score || 20,
          desc: c.desc || ''
        }));
        setCriteriaList(currentCriteria);
      }

      const data = await evaluatorService.fetchEvaluationDetail(assignmentId);
      if (data) {
        setAssignmentData(data);

        // Fetch signed URL if file exists
        if (data.papers?.file_url) {
          try {
            const signed = await evaluatorService.getPaperSignedUrl(data.papers.file_url);
            setPdfUrl(signed);
          } catch (e) {
            console.log('Error fetching signed URL:', e);
          }
        }

        // Fetch signed URL for docx if exists
        if (data.papers?.docx_url) {
          try {
            const signedDocx = await evaluatorService.getPaperSignedUrl(data.papers.docx_url);
            setDocxUrl(signedDocx);
          } catch (e) {
            console.log('Error fetching docx signed URL:', e);
          }
        }

        if (data.phase2_completed_at) {
          setIsEdit(true);
          const savedScores = data.scores_phase2 || {};
          const loadedScores: Record<string, string> = {};

          currentCriteria.forEach(c => {
            if (savedScores[c.id] !== undefined) {
              loadedScores[c.id] = String(savedScores[c.id]);
            } else if (c.key === 'creativity' || c.id === 'creativity') {
              loadedScores[c.id] = (data.phase2_score_creativity !== null ? data.phase2_score_creativity : '').toString();
            } else if (c.key === 'methodology' || c.id === 'methodology') {
              loadedScores[c.id] = (data.phase2_score_methodology !== null ? data.phase2_score_methodology : '').toString();
            } else if (c.key === 'usefulness' || c.id === 'usefulness') {
              loadedScores[c.id] = (data.phase2_score_usefulness !== null ? data.phase2_score_usefulness : '').toString();
            } else if (c.key === 'paper' || c.id === 'paper') {
              loadedScores[c.id] = (data.phase2_score_paper !== null ? data.phase2_score_paper : '').toString();
            } else if (c.key === 'presentation' || c.id === 'presentation') {
              loadedScores[c.id] = (data.phase2_score_presentation !== null ? data.phase2_score_presentation : '').toString();
            } else {
              loadedScores[c.id] = String(savedScores[c.id] ?? '');
            }
          });

          setScores(loadedScores);
          setComments(data.comments_to_admin || '');
        }
      }
    } catch (e) {
      console.log('Error loading evaluation detail:', e);
    }
  };

  const handleDownload = async () => {
    if (!pdfUrl && !assignmentData?.papers?.file_url) {
      showAlert('ไม่พบไฟล์', 'ไม่พบไฟล์ PDF สำหรับบทความนี้');
      return;
    }
    try {
      setIsDownloading(true);
      const url = pdfUrl || await evaluatorService.getPaperSignedUrl(assignmentData.papers.file_url);
      Linking.openURL(url);
    } catch (e) {
      showAlert('Error', 'ไม่สามารถดาวน์โหลดไฟล์ได้');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadWord = async () => {
    if (!docxUrl && !assignmentData?.papers?.docx_url) {
      showAlert('ไม่พบไฟล์', 'ไม่พบไฟล์ Word สำหรับบทความนี้');
      return;
    }
    try {
      setIsDownloadingWord(true);
      const url = docxUrl || await evaluatorService.getPaperSignedUrl(assignmentData.papers.docx_url);
      Linking.openURL(url);
    } catch (e) {
      showAlert('Error', 'ไม่สามารถดาวน์โหลดไฟล์ Word ได้');
    } finally {
      setIsDownloadingWord(false);
    }
  };

  // Auto-open PDF when navigated with openPdf=true
  useEffect(() => {
    if (openPdf && assignmentData?.papers?.file_url) {
      handleDownload();
    }
  }, [openPdf, assignmentData]);

  const totalScore = Object.values(scores).reduce((sum, val) => sum + (parseInt(val) || 0), 0);

  // Computed presentation schedule and real committee names (จากตอนจัดตารางห้องประชุม)
  const sched = assignmentData?.papers?.schedules?.[0];
  const reviewers: string[] = assignmentData?.committee_reviewers || [];
  const chairName = assignmentData?.room_chair || sched?.session_chair || sched?.chair || (reviewers.length > 0 ? reviewers[0] : 'อาจารย์ สมพร อ่อนช้อย');
  const committeeName = assignmentData?.room_committee || sched?.committee || (reviewers.length > 1 ? reviewers.slice(1).join(', ') : (reviewers.length === 1 ? reviewers[0] : 'นายองกร ละอองเดช, นายชโยดม อาพร'));

  const handleScoreChange = (id: string, val: string, max: number = 20) => {
    if (readOnly) return;
    if (val === '') {
      setScores(prev => ({ ...prev, [id]: '' }));
      return;
    }
    const cleanNum = val.replace(/[^0-9]/g, '');
    let num = parseInt(cleanNum, 10);
    if (isNaN(num)) num = 0;
    num = Math.min(max, Math.max(0, num));
    setScores(prev => ({ ...prev, [id]: num.toString() }));
  };

  const handleSetMaxScore = (id: string, max: number) => {
    if (readOnly) return;
    setScores(prev => ({ ...prev, [id]: max.toString() }));
  };

  const performSubmit = async () => {
    try {
      setIsSubmitting(true);
      const scorePayload: Record<string, number> = {};
      criteriaList.forEach(c => {
        scorePayload[c.id] = parseInt(scores[c.id]) || 0;
      });
      await evaluatorService.submitPhase2(assignmentId, scorePayload, comments);
      console.log('Phase 2 submit successful');
      setShowSuccessModal(true);
    } catch (error: any) {
      console.error('Submit failed:', error);
      showAlert('Submission Error', error.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    console.log('Submit pressed. isEdit:', isEdit, 'AssignmentId:', assignmentId);

    if (!assignmentId) {
      showAlert('Error', 'ไม่พบรหัสงานประเมิน (Assignment ID missing)');
      return;
    }

    // Identify missing criteria
    const missing = criteriaList.filter(c => !scores[c.id] || scores[c.id].trim() === '');
    if (missing.length > 0) {
      const missingLabels = missing.map(m => m.label.split('.')[0]).join(', ');
      showAlert('ข้อมูลไม่ครบถ้วน', `กรุณากรอกคะแนนข้อที่ : ${missingLabels}`);
      return;
    }

    if (isEdit) {
      Keyboard.dismiss();
      setShowConfirmModal(true);
    } else {
      performSubmit();
    }
  };

  return (
    <SafeAreaView
      // 💡 บังคับล็อกความสูงเฉพาะบนเว็บ เพื่อไม่ให้ Layout ขยายเกินกรอบ
      style={isWeb ? { height: windowHeight, backgroundColor: '#F8FAFC' } : { flex: 1, backgroundColor: '#F8FAFC' }}
      edges={['top']}
    >
      {/* Confirmation Modal */}
      <Modal visible={showConfirmModal} transparent animationType="fade" onRequestClose={() => setShowConfirmModal(false)}>
        <View className="flex-1 bg-black/60 items-center justify-center px-8">
          <View className="bg-white w-full rounded-[32px] overflow-hidden p-8 shadow-2xl">
            <View className="items-center mb-6">
              <View className="w-18 h-18 bg-amber-100 rounded-full items-center justify-center mb-5" style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center' }}>
                <AlertCircle size={36} color="#D97706" />
              </View>
              <T.Headline className="text-2xl text-center text-slate-800 mb-2" style={{ fontFamily: 'Sarabun_700Bold' }}>ยืนยันการแก้ไข</T.Headline>
              <T.ThaiBody className="text-center text-slate-500 leading-relaxed" style={{ fontFamily: 'Sarabun_400Regular' }}>
                บทความนี้ถูกประเมินไปแล้ว คุณต้องการบันทึกคะแนนชุดใหม่ใช่หรือไม่?
              </T.ThaiBody>
            </View>

            <View className="space-y-3">
              <TouchableOpacity
                onPress={() => {
                  setShowConfirmModal(false);
                  setTimeout(performSubmit, 100);
                }}
                className="w-full py-4 rounded-[20px] items-center shadow-lg shadow-green-200"
                style={{ backgroundColor: '#5A9E3A' }}
              >
                <T.Title color="white" style={{ color: '#FFFFFF', fontFamily: 'Sarabun_700Bold' }}>ตกลง</T.Title>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setShowConfirmModal(false)}
                className="w-full py-4 bg-slate-100 rounded-[20px] items-center"
              >
                <T.Title className="text-slate-500" style={{ fontFamily: 'Sarabun_700Bold' }}>ยกเลิก</T.Title>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Success Modal */}
      <Modal visible={showSuccessModal} transparent animationType="fade" onRequestClose={() => { }}>
        <View className="flex-1 bg-black/60 items-center justify-center px-8" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 32,
              padding: 36,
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
            <View className="items-center mb-6" style={{ alignItems: 'center' }}>
              <View className="w-20 h-20 bg-emerald-100 rounded-full items-center justify-center mb-5" style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: '#D1FAE5', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
                <CheckCircle2 size={36} color="#059669" />
              </View>
              <T.Headline className="text-2xl text-center text-slate-800 mb-2" style={{ textAlign: 'center', marginBottom: 8, fontFamily: 'Sarabun_700Bold' }}>ส่งผลการประเมินสำเร็จ!</T.Headline>
              <T.ThaiBody className="text-center text-slate-400 leading-relaxed mb-1" style={{ fontFamily: 'Sarabun_400Regular', textAlign: 'center', marginBottom: 4 }}>
                ระบบได้บันทึกคะแนนรอบการนำเสนอเรียบร้อยแล้ว
              </T.ThaiBody>
            </View>

            <View style={{ width: '100%', marginTop: 8 }}>
              <TouchableOpacity
                onPress={() => {
                  setShowSuccessModal(false);
                  navigation.goBack();
                }}
                className="w-full py-4 rounded-[20px] items-center shadow-lg shadow-green-200"
                style={{ backgroundColor: '#5A9E3A', width: '100%', borderRadius: 20, paddingVertical: 15, alignItems: 'center' }}
              >
                <T.Title color="white" style={{ color: '#FFFFFF', fontFamily: 'Sarabun_700Bold' }}>กลับไปยังรายการบทความ</T.Title>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <AppHeader
        title="ประเมินการนำเสนอ"
        subtitle="PHASE 2 EVALUATION"
        leftAction={{
          icon: ChevronLeft,
          onPress: () => navigation.goBack(),
        }}
      />

      <View className="flex-1">
        {/* 💡 ลบ overflowY: 'auto' ออกและใช้ style={ {flex: 1} } เพื่อให้ Web Scroll ได้ถูกต้อง */}
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 24, paddingTop: 16, paddingBottom: 140 }}
          showsVerticalScrollIndicator={isWeb}
          style={{ flex: 1 }}
        >
          <View className="space-y-6">

            {/* Paper Details Card with Side Border */}
            <View className="bg-white rounded-3xl overflow-hidden shadow-xs border border-slate-200/80 relative">
              {/* Green Side Border */}
              <View className="absolute left-0 top-0 bottom-0 w-2 bg-[#5A9E3A]" />

              <View className="p-0">
                {/* Top Header Section (Presentation Info) */}
                <View className="px-5 sm:px-6 py-3.5 bg-slate-50 border-b border-slate-100 flex-row justify-between items-center flex-wrap gap-2">
                  <View className="flex-row items-center gap-2.5 flex-1 min-w-[180px] pr-2">
                    <View className="w-9 h-9 rounded-xl bg-emerald-100 items-center justify-center shrink-0">
                      <Users size={18} color="#059669" />
                    </View>
                    <View className="flex-1 min-w-0">
                      <T.Headline className="text-[13px] sm:text-sm font-bold text-slate-800 leading-snug" numberOfLines={1}>
                        ข้อมูลการนำเสนอและคณะกรรมการ
                      </T.Headline>
                      <T.Label className="text-[10px] text-slate-400 uppercase tracking-wide mt-0.5" numberOfLines={1}>
                        PRESENTATION SESSION & COMMITTEE
                      </T.Label>
                    </View>
                  </View>
                  <View className="px-2.5 py-0.5 bg-emerald-50 border border-emerald-200 rounded-full shrink-0">
                    <T.Label className="text-[10px] font-bold text-emerald-800">On-site</T.Label>
                  </View>
                </View>

                <View className="p-5 sm:p-6">
                  {/* Title */}
                  <T.Headline className="text-lg sm:text-xl font-bold text-slate-900 leading-snug mb-4">
                    {title}
                  </T.Headline>

                  {/* Presentation Details (Schedule, Room, and Responsive Track) */}
                  <View className="flex-row flex-wrap items-center gap-2 mb-5">
                    {/* Time Badge */}
                    <View className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 shrink-0">
                      <Clock size={13} color="#059669" />
                      <T.Label className="text-xs text-emerald-950 font-bold">
                        {sched?.start_time ? new Date(sched.start_time).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) : '09:00'} น.
                      </T.Label>
                    </View>

                    {/* Room Badge */}
                    <View className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200/80 shrink-0 max-w-[200px]">
                      <MapPin size={13} color="#E11D48" />
                      <T.Label className="text-xs text-rose-950 font-bold" numberOfLines={1}>
                        {sched?.room_name || 'ห้องประชุม'}
                      </T.Label>
                    </View>

                    {/* Track Badge (Flex-shrink and wrapping so it NEVER overflows) */}
                    <View className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200/80 max-w-full flex-shrink">
                      <BookOpen size={13} color="#0284C7" />
                      <T.Label className="text-xs text-sky-950 font-bold flex-1 min-w-0" numberOfLines={2}>
                        {assignmentData?.papers?.track || 'General'}
                      </T.Label>
                    </View>
                  </View>

                  {/* คณะกรรมการประจำห้องประชุม (Session Chair & Committees) */}
                  <View className="bg-slate-50/90 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
                    {/* ประธานกรรมการ */}
                    <View className="flex-row items-start gap-3">
                      <View className="w-9 h-9 rounded-xl bg-amber-100 items-center justify-center shrink-0 mt-0.5">
                        <Award size={18} color="#D97706" />
                      </View>
                      <View className="flex-1 min-w-0">
                        <T.Label className="text-[10px] text-amber-800 font-bold uppercase tracking-wider mb-0.5">
                          ประธานกรรมการ (CHAIR)
                        </T.Label>
                        <T.Headline className="text-sm font-bold text-slate-800 leading-snug" numberOfLines={2}>
                          {chairName}
                        </T.Headline>
                      </View>
                    </View>

                    <View className="h-px bg-slate-200/70 w-full my-1" />

                    {/* กรรมการ */}
                    <View className="flex-row items-start gap-3">
                      <View className="w-9 h-9 rounded-xl bg-blue-100 items-center justify-center shrink-0 mt-0.5">
                        <Users size={18} color="#2563EB" />
                      </View>
                      <View className="flex-1 min-w-0">
                        <T.Label className="text-[10px] text-blue-800 font-bold uppercase tracking-wider mb-0.5">
                          กรรมการ (COMMITTEE)
                        </T.Label>
                        <T.Headline className="text-sm font-bold text-slate-800 leading-snug" numberOfLines={3}>
                          {committeeName}
                        </T.Headline>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* Scoring Header */}
            <View className="flex-row items-center justify-between mt-6 mb-2 px-2">
              <View className="flex-row items-center gap-2">
                <Cast size={22} color="#5A9E3A" />
                <T.Display className="text-[18px] sm:text-[19px] text-[#0f172a] font-bold">ให้คะแนนนำเสนอ</T.Display>
              </View>
              <View className="flex-row items-center gap-1.5 px-3 py-1 bg-emerald-50 rounded-full border border-emerald-200">
                <T.Headline className="text-sm text-emerald-700 font-bold">รวม : {totalScore}/100</T.Headline>
              </View>
            </View>

            {/* Criteria List with Generous Spacing */}
            <View style={{ gap: 16 }}>
              {criteriaList.map((c, idx) => {
                const currentVal = scores[c.id] !== undefined ? scores[c.id] : '';
                return (
                  <View 
                    key={c.id} 
                    className="bg-white p-5 sm:p-6 rounded-[28px] shadow-xs border border-slate-200/90 flex-row items-center justify-between"
                  >
                    <View className="flex-1 pr-4">
                      <T.Headline className="text-[15px] sm:text-base font-bold text-slate-800 leading-snug">
                        {c.label}
                      </T.Headline>
                      {!!c.desc && (
                        <T.Body className="text-xs text-slate-500 mt-1 leading-relaxed">{c.desc}</T.Body>
                      )}
                    </View>

                    {/* Spacious Score Box with Max Indicator */}
                    <View className="items-center shrink-0">
                      <View 
                        className="bg-slate-50 border-2 border-emerald-300 rounded-2xl items-center justify-center px-2"
                        style={{ width: 80, height: 60 }}
                      >
                        <TextInput
                          keyboardType="number-pad"
                          placeholder="0"
                          placeholderTextColor="#94A3B8"
                          editable={!readOnly}
                          value={currentVal}
                          onChangeText={(v) => handleScoreChange(c.id, v, c.max)}
                          className="text-2xl text-emerald-800 text-center font-bold p-0"
                          style={{ fontFamily: 'Sarabun_700Bold', opacity: readOnly ? 0.7 : 1, width: '100%' }}
                        />
                        <T.Label color="#64748B" className="text-[10px] font-bold">เต็ม {c.max}</T.Label>
                      </View>

                      {!readOnly && (
                        <TouchableOpacity
                          onPress={() => handleSetMaxScore(c.id, c.max)}
                          className="mt-1.5 px-2 py-0.5 bg-emerald-50 rounded-md border border-emerald-200"
                        >
                          <T.Label className="text-[10px] font-bold text-emerald-700">ให้เต็ม</T.Label>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Comments Section */}
            <View className="mt-6">
              <T.Headline className="text-base text-[#1e293b] mb-4 ml-2">ข้อเสนอแนะเพิ่มเติม (Comments)</T.Headline>
              <View className="bg-white rounded-[24px] p-6 shadow-sm border border-slate-100">
                <TextInput
                  multiline
                  value={comments}
                  editable={!readOnly}
                  onChangeText={setComments}
                  placeholder={readOnly ? "ไม่มีข้อเสนอแนะ" : "พิมพ์ข้อเสนอแนะ..."}
                  placeholderTextColor="#94a3b8"
                  className="text-[16px] text-[#334155] min-h-[120px]"
                  style={{ fontFamily: 'Sarabun_400Regular', textAlignVertical: 'top', opacity: readOnly ? 0.7 : 1 }}
                />
              </View>
            </View>

          </View>
        </ScrollView>
      </View>

      {/* Footer Submit Button with Safe Insets for Android Navigation Bar */}
      {!readOnly && (
        <View 
          className="bg-white border-t border-slate-100 shadow-md"
          style={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 16) + (Platform.OS === 'android' ? 12 : 6),
          }}
        >
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={isSubmitting}
            activeOpacity={0.8}
            className="w-full py-4 rounded-[22px] flex-row items-center justify-center gap-3 shadow-md shadow-green-100"
            style={{ backgroundColor: '#5A9E3A' }}
          >
            {isSubmitting ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                <Award size={20} color="white" />
                <T.Headline color="white" className="text-lg">
                  {isEdit ? 'ยืนยันการแก้ไขคะแนน' : 'ยืนยันผลการตัดสิน'}
                </T.Headline>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}