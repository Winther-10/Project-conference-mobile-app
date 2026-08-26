import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, KeyboardAvoidingView, Platform, Alert, ActivityIndicator, Keyboard, Modal, Linking, useWindowDimensions } from 'react-native';
import { ChevronLeft, FileText, Award, MessageSquare, Send, X, Cast, Video, Trophy, Users, Star, CheckCircle2, User, Clock, MapPin, AlertCircle, Download, BookOpen } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { evaluatorService, StarRatings } from '../services/evaluatorService';
import { T } from '../components/Typography';
import { Colors } from '../theme/tokens';
import { WebView } from 'react-native-webview';
import { LinearGradient } from 'expo-linear-gradient';
import { AppHeader } from '../components/AppHeader';

const CRITERIA = [
  { id: 'creativity', label: '1. ความคิดสร้างสรรค์ (20)', thaiLabel: 'Creativity', max: 20 },
  { id: 'methodology', label: '2. วิธีดำเนินการวิจัย (20)', thaiLabel: 'Methodology', max: 20 },
  { id: 'usefulness', label: '3. ประโยชน์ที่ได้รับ (20)', thaiLabel: 'Usefulness', max: 20 },
  { id: 'paper', label: '4. คุณภาพบทความวิจัย (20)', thaiLabel: 'Paper Quality', max: 20 },
  { id: 'presentation', label: '5. การนำเสนอ/ตอบคำถาม (20)', thaiLabel: 'Presentation Skills', max: 20 },
];

export default function ReviewPhase2Screen({ navigation, route }: any) {
  const {
    assignmentId,
    paperId = 'N/A',
    title = 'Untitled Presentation',
    readOnly = false,
    authorName,
    authorUni,
    openPdf = false,
  } = (route.params || {}) as any;

  const [scores, setScores] = useState<{ [key: string]: string }>({
    creativity: '', methodology: '', usefulness: '', paper: '', presentation: ''
  });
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
          setScores({
            creativity: (data.phase2_score_creativity !== null ? data.phase2_score_creativity : '').toString(),
            methodology: (data.phase2_score_methodology !== null ? data.phase2_score_methodology : '').toString(),
            usefulness: (data.phase2_score_usefulness !== null ? data.phase2_score_usefulness : '').toString(),
            paper: (data.phase2_score_paper !== null ? data.phase2_score_paper : '').toString(),
            presentation: (data.phase2_score_presentation !== null ? data.phase2_score_presentation : '').toString(),
          });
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

  const handleScoreChange = (id: string, val: string) => {
    let num = parseInt(val);
    if (isNaN(num)) num = 0;
    num = Math.min(20, Math.max(0, num));
    setScores(prev => ({ ...prev, [id]: val === '' ? '' : num.toString() }));
  };

  const performSubmit = async () => {
    try {
      setIsSubmitting(true);
      const stars: StarRatings = {
        creativity: parseInt(scores.creativity) || 0,
        methodology: parseInt(scores.methodology) || 0,
        usefulness: parseInt(scores.usefulness) || 0,
        paper: parseInt(scores.paper) || 0,
        presentation: parseInt(scores.presentation) || 0,
      };
      await evaluatorService.submitPhase2(assignmentId, stars, comments);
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
    const missing = CRITERIA.filter(c => !scores[c.id] || scores[c.id].trim() === '');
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
      style={isWeb ? { height: windowHeight, backgroundColor: '#FFFFFF' } : { flex: 1, backgroundColor: '#FFFFFF' }}
      edges={['top']}
    >
      {/* Confirmation Modal */}
      <Modal visible={showConfirmModal} transparent animationType="fade" onRequestClose={() => setShowConfirmModal(false)}>
        <View className="flex-1 bg-black/60 items-center justify-center px-8">
          <Animated.View entering={FadeInUp} className="bg-white w-full rounded-[40px] overflow-hidden p-10">
            <View className="items-center mb-6">
              <View className="w-20 h-20 bg-amber-100 rounded-full items-center justify-center mb-6">
                <AlertCircle size={40} color="#D97706" />
              </View>
              <T.Headline className="text-2xl text-center text-slate-800 mb-2">ยืนยันการแก้ไข</T.Headline>
              <T.ThaiBody className="text-center text-slate-400 leading-relaxed" style={{ fontFamily: 'Sarabun_400Regular' }}>
                บทความนี้ถูกประเมินไปแล้ว คุณต้องการบันทึกคะแนนชุดใหม่ใช่หรือไม่?
              </T.ThaiBody>
            </View>

            <View className="space-y-4">
              <TouchableOpacity
                onPress={() => {
                  setShowConfirmModal(false);
                  setTimeout(performSubmit, 100);
                }}
                className="w-full py-5 rounded-[24px] items-center shadow-lg shadow-green-200"
                style={{ backgroundColor: '#5A9E3A' }}
              >
                <T.Title color="white">ตกลง</T.Title>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setShowConfirmModal(false)}
                className="w-full py-5 bg-slate-100 rounded-[24px] items-center"
              >
                <T.Title className="text-slate-500">ยกเลิก</T.Title>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* Success Modal */}
      <Modal visible={showSuccessModal} transparent animationType="fade" onRequestClose={() => { }}>
        <View className="flex-1 bg-black/60 items-center justify-center px-8" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <Animated.View
            entering={FadeInUp}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 32,
              padding: 40,
              width: '100%',
              maxWidth: 420,
              alignItems: 'center',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 20 },
              shadowOpacity: 0.2,
              shadowRadius: 25,
              elevation: 24,
            }}
          >
            <View className="items-center mb-6" style={{ alignItems: 'center' }}>
              <View className="w-20 h-20 bg-emerald-100 rounded-full items-center justify-center mb-6" style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: '#D1FAE5', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
                <CheckCircle2 size={40} color="#059669" />
              </View>
              <T.Headline className="text-2xl text-center text-slate-800 mb-2" style={{ textAlign: 'center', marginBottom: 8 }}>ส่งผลการประเมินสำเร็จ!</T.Headline>
              <T.ThaiBody className="text-center text-slate-400 leading-relaxed mb-1" style={{ fontFamily: 'Sarabun_400Regular', textAlign: 'center', marginBottom: 4 }}>
                บันทึกผลการประเมินสำหรับบทความ
              </T.ThaiBody>
              <T.Headline className="text-sm text-center text-emerald-600 font-bold mb-4" style={{ fontFamily: 'Sarabun_700Bold', textAlign: 'center', color: '#059669', marginBottom: 16 }}>
                {paperId}
              </T.Headline>
              <T.ThaiBody className="text-center text-slate-400 leading-relaxed" style={{ fontFamily: 'Sarabun_400Regular', textAlign: 'center' }}>
                บันทึกผลการตัดสินเรียบร้อยแล้ว
              </T.ThaiBody>
            </View>

            <View style={{ width: '100%', marginTop: 8 }}>
              <TouchableOpacity
                onPress={() => {
                  setShowSuccessModal(false);
                  setTimeout(() => {
                    navigation.goBack();
                  }, 100);
                }}
                className="w-full py-5 rounded-[24px] items-center shadow-lg shadow-green-200"
                style={{ backgroundColor: '#5A9E3A', width: '100%', borderRadius: 24, paddingVertical: 18, alignItems: 'center' }}
              >
                <T.Title color="white" style={{ color: '#FFFFFF' }}>กลับไปหน้ารายการบทความ</T.Title>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* Standardized Header */}
      <AppHeader
        title={paperId}
        subtitle={readOnly ? "Evaluation Summary (View Only)" : "Phase 2: On-site Form"}
        leftAction={{
          icon: ChevronLeft,
          onPress: () => navigation.goBack()
        }}
      />

      {/* 💡 นำ overflow: 'hidden' ออกไปใช้ flex-1 แทน */}
      <View className="flex-1">

        {/* 💡 ลบ overflowY: 'auto' ออกและใช้ style={ {flex: 1} } เพื่อให้ Web Scroll ได้ถูกต้อง */}
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 20, paddingBottom: 140 }}
          showsVerticalScrollIndicator={isWeb}
          style={{ flex: 1 }}
        >
          <View className="space-y-6">

            {/* Paper Details Card with Side Border */}
            <View className="bg-white rounded-[32px] overflow-hidden shadow-sm border border-slate-100 relative">
              {/* Green Side Border */}
              <View className="absolute left-0 top-0 bottom-0 w-2 bg-[#A2CB8B]" />

              <View className="p-0">
                {/* Top Header Section (Presentation Info) */}
                <View className="px-6 py-4 bg-[#f8fafc] border-b border-slate-100 flex-row justify-between items-center ml-2">
                  <View className="flex-row items-center gap-3.5 flex-1 pr-3">
                    <View className="w-11 h-11 rounded-2xl bg-emerald-100/90 items-center justify-center shrink-0">
                      <Users size={22} color="#059669" />
                    </View>
                    <View className="flex-1">
                      <T.Headline className="text-[15px] font-bold text-slate-800 leading-snug">ข้อมูลการนำเสนอและคณะกรรมการ</T.Headline>
                      <T.Label className="text-[10px] text-slate-400 uppercase tracking-wide mt-0.5">PRESENTATION SESSION & COMMITTEE</T.Label>
                    </View>
                  </View>
                  <View className="px-3.5 py-1.5 bg-emerald-50 border border-emerald-200/80 rounded-full shrink-0">
                    <T.Label className="text-[11px] font-bold text-emerald-800">On-site</T.Label>
                  </View>
                </View>

                <View className="p-6 sm:p-7 ml-2">
                  {/* Title */}
                  <T.Headline className="text-[21px] text-slate-900 leading-8 mb-6">{title}</T.Headline>

                  {/* Presentation Details (Schedule & Location) */}
                  <View className="flex-row flex-wrap items-center gap-3 mb-7">
                    <View className="flex-row items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-50/90 border border-emerald-200/70">
                      <Clock size={15} color="#059669" />
                      <T.Headline className="text-xs text-emerald-950 font-bold">
                        {sched?.start_time ? new Date(sched.start_time).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) : '09:00'} น.
                      </T.Headline>
                    </View>
                    <View className="flex-row items-center gap-2 px-4 py-2.5 rounded-2xl bg-rose-50/90 border border-rose-200/70">
                      <MapPin size={15} color="#E11D48" />
                      <T.Headline className="text-xs text-rose-950 font-bold">
                        {sched?.room_name || 'ห้องประชุมทานตะวัน'}
                      </T.Headline>
                    </View>
                    <View className="flex-row items-center gap-2 px-4 py-2.5 rounded-2xl bg-sky-50/90 border border-sky-200/70">
                      <BookOpen size={15} color="#0284C7" />
                      <T.Headline className="text-xs text-sky-950 font-bold">
                        {assignmentData?.papers?.track || 'General'}
                      </T.Headline>
                    </View>
                  </View>

                  {/* คณะกรรมการประจำห้องประชุม (Session Chair & Committees) */}
                  <View className="bg-slate-50/90 border border-slate-200/80 rounded-3xl p-6 space-y-4 shadow-sm">
                    {/* ประธานกรรมการ */}
                    <View className="flex-row items-start gap-3.5">
                      <View className="w-10 h-10 rounded-2xl bg-amber-100 items-center justify-center shrink-0 mt-0.5">
                        <Award size={20} color="#D97706" />
                      </View>
                      <View className="flex-1 min-w-0">
                        <T.Label className="text-[11px] text-amber-800 font-bold uppercase tracking-wider mb-1">ประธานกรรมการ (CHAIR)</T.Label>
                        <T.Headline className="text-[15px] font-bold text-slate-800 leading-snug">
                          {chairName}
                        </T.Headline>
                      </View>
                    </View>

                    <View className="h-px bg-slate-200/80 w-full my-1" />

                    {/* กรรมการ */}
                    <View className="flex-row items-start gap-3.5">
                      <View className="w-10 h-10 rounded-2xl bg-blue-100 items-center justify-center shrink-0 mt-0.5">
                        <Users size={20} color="#2563EB" />
                      </View>
                      <View className="flex-1 min-w-0">
                        <T.Label className="text-[11px] text-blue-800 font-bold uppercase tracking-wider mb-1">กรรมการ (COMMITTEE)</T.Label>
                        <T.Headline className="text-[15px] font-bold text-slate-800 leading-snug">
                          {committeeName}
                        </T.Headline>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* Scoring Header */}
            <View className="flex-row items-center justify-between mt-4 px-2">
              <View className="flex-row items-center gap-2">
                <Cast size={24} color="#5A9E3A" />
                <T.Display className="text-[19px] text-[#0f172a]">ให้คะแนนนำเสนอ</T.Display>
              </View>
              <View className="flex-row items-center gap-1">
                <View className="w-5 h-5 bg-[#A2CB8B] rounded-full" />
                <T.Headline className="text-lg text-[#94a3b8]">{totalScore}/100</T.Headline>
              </View>
            </View>

            {/* Criteria List */}
            <View className="space-y-4">
              {CRITERIA.map((c, idx) => (
                <View key={c.id} className="bg-white p-5 py-6 rounded-[24px] shadow-sm border border-slate-100 flex-row items-center justify-between">
                  <T.Headline className="text-[15px] text-[#1e293b] flex-1 pr-4">{c.label}</T.Headline>

                  <View className="bg-[#f1f5f9] rounded-xl w-20 h-14 items-center justify-center">
                    <TextInput
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor="#cbd5e1"
                      editable={!readOnly}
                      value={scores[c.id]}
                      onChangeText={(v) => handleScoreChange(c.id, v)}
                      className="text-[20px] text-[#334155] w-full text-center"
                      style={{ fontFamily: 'Sarabun_700Bold', opacity: readOnly ? 0.7 : 1 }}
                    />
                  </View>
                </View>
              ))}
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

      {/* Footer Submit Button - Only show if NOT readOnly */}
      {!readOnly && (
        <View className="p-6 bg-white border-t border-slate-50">
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={isSubmitting}
            activeOpacity={0.8}
            className="w-full py-5 rounded-[24px] flex-row items-center justify-center gap-3 shadow-lg shadow-green-100"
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