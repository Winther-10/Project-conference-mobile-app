import React, { useState, useEffect } from 'react';
import { 
  View, Text, TouchableOpacity, ScrollView, TextInput, Platform, 
  Alert, ActivityIndicator, Linking, Keyboard, Modal, useWindowDimensions 
} from 'react-native';
import { 
  ChevronLeft, FileText, Edit, AlertCircle, X, Scale, Send, 
  BookOpen, FileDiff, CheckCircle2, UploadCloud, Paperclip, 
  Trash2, PenLine, ExternalLink, Layers, ShieldCheck, Eye, Edit3,
  Plus, Minus, Check
} from 'lucide-react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { evaluatorService } from '../services/evaluatorService';
import { T } from '../components/Typography';
import { Colors } from '../theme/tokens';
import { AppHeader } from '../components/AppHeader';
import { supabase } from '../lib/supabase';

export default function EvaluationFormPhase1Screen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { 
    paperId = 'CS-000', 
    assignmentId, 
    title = 'Untitled Article', 
    pdfUrl, 
    docxUrl, 
    readOnly = false, 
    authorName, 
    authorUni 
  } = (route.params || {}) as any;

  const [criteriaList, setCriteriaList] = useState<Array<{ id: string; key: string; label: string; max: number; desc: string }>>([
    { id: 'sig', key: 'sig', label: '1. ความสำคัญของปัญหา', max: 10, desc: 'ความชัดเจนของวัตถุประสงค์และความสำคัญของงานวิจัย' },
    { id: 'meth', key: 'meth', label: '2. ระเบียบวิธีวิจัย', max: 30, desc: 'ความถูกต้องของขั้นตอนการดำเนินงานและเครื่องมือ' },
    { id: 'res', key: 'res', label: '3. ผลการทดลอง/สรุปผล', max: 40, desc: 'ความน่าเชื่อถือของข้อมูลและการสรุปผลการวิจัย' },
    { id: 'cla', key: 'cla', label: '4. การเขียนและอ้างอิง', max: 20, desc: 'ความถูกต้องทางภาษาและการอ้างอิงตามมาตรฐาน' }
  ]);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [criteriaComments, setCriteriaComments] = useState<Record<string, string>>({});
  const [decision, setDecision] = useState<string>('');
  const [generalComment, setGeneralComment] = useState<string>('');
  const [adminComment, setAdminComment] = useState<string>('');

  // Feedback File state
  const [feedbackFile, setFeedbackFile] = useState<any | null>(null);
  const [feedbackFileName, setFeedbackFileName] = useState<string | null>(null);
  const [feedbackFileSize, setFeedbackFileSize] = useState<number | null>(null);
  const [existingFeedbackUrl, setExistingFeedbackUrl] = useState<string | null>(null);

  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);

  const { height: windowHeight } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';

  useEffect(() => {
    if (assignmentId) {
      loadExistingEvaluation();
    }
  }, [assignmentId]);

  const loadExistingEvaluation = async () => {
    try {
      setIsLoadingData(true);
      // 1. Fetch dynamic criteria from system_settings
      const critConfig = await evaluatorService.fetchEvaluationCriteria();
      let currentCriteria = criteriaList;
      if (critConfig?.phase1 && critConfig.phase1.length > 0) {
        currentCriteria = critConfig.phase1.map((c, idx) => ({
          id: c.id || c.key || `crit_${idx + 1}`,
          key: c.key || c.id || `crit_${idx + 1}`,
          label: c.label || `เกณฑ์ที่ ${idx + 1}`,
          max: c.max_score || 20,
          desc: c.desc || ''
        }));
        setCriteriaList(currentCriteria);
      }

      const data = await evaluatorService.fetchEvaluationDetail(assignmentId);
      if (data && (data.status === 'completed' || data.total_score !== null)) {
        setIsEdit(true);

        const savedScores = data.scores_phase1 || {};
        const savedComments = data.comments_phase1 || {};
        const loadedScores: Record<string, string> = {};
        const loadedComments: Record<string, string> = {};

        currentCriteria.forEach(c => {
          if (savedScores[c.id] !== undefined) {
            loadedScores[c.id] = String(savedScores[c.id]);
          } else if (c.key === 'sig' || c.id === 'significance') {
            loadedScores[c.id] = (data.score_significance ?? 0).toString();
          } else if (c.key === 'meth' || c.id === 'methodology') {
            loadedScores[c.id] = (data.score_methodology ?? 0).toString();
          } else if (c.key === 'res' || c.id === 'results') {
            loadedScores[c.id] = (data.score_results ?? 0).toString();
          } else if (c.key === 'cla' || c.id === 'clarity') {
            loadedScores[c.id] = (data.score_clarity ?? 0).toString();
          } else {
            loadedScores[c.id] = String(savedScores[c.id] ?? '');
          }

          if (savedComments[c.id] !== undefined) {
            loadedComments[c.id] = savedComments[c.id];
          } else if (c.key === 'sig' || c.id === 'significance') {
            loadedComments[c.id] = data.comment_signifinance || '';
          } else if (c.key === 'meth' || c.id === 'methodology') {
            loadedComments[c.id] = data.comment_methodology || '';
          } else if (c.key === 'res' || c.id === 'results') {
            loadedComments[c.id] = data.comment_results || '';
          } else if (c.key === 'cla' || c.id === 'clarity') {
            loadedComments[c.id] = data.comment_clarity || '';
          } else {
            loadedComments[c.id] = savedComments[c.id] || '';
          }
        });

        setScores(loadedScores);
        setCriteriaComments(loadedComments);
        const rawDec = data.decision || '';
        const mappedDec = (rawDec === 'minor_revision' || rawDec === 'major_revision') ? 'revision' : rawDec;
        setDecision(mappedDec);
        setGeneralComment(data.comments_to_author || '');
        setAdminComment(data.comments_to_admin || '');
        const rawFeedback = data.feedback_file_url || (data as any).feedback_url;
        if (rawFeedback) {
          let resolved = String(rawFeedback).trim();
          if (!resolved.startsWith('http://') && !resolved.startsWith('https://')) {
            const bucket = resolved.startsWith('feedback/') ? 'feedback_files' : 'papers';
            const cleanPath = resolved.replace(/^(feedback_files\/|papers\/)/, '');
            const { data: pubData } = supabase.storage.from(bucket).getPublicUrl(cleanPath);
            resolved = pubData?.publicUrl || resolved;
          }
          setExistingFeedbackUrl(resolved);
        }
      }
    } catch (e) {
      console.log('No existing evaluation found or error:', e);
    } finally {
      setIsLoadingData(false);
    }
  };

  const handlePickFeedbackFile = async () => {
    if (readOnly) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/zip',
          'application/x-zip-compressed',
        ],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        if (asset.size && asset.size > 10 * 1024 * 1024) {
          Alert.alert('ไฟล์มีขนาดใหญ่เกินไป', 'กรุณาเลือกไฟล์ขนาดไม่เกิน 10MB');
          return;
        }
        setFeedbackFile(asset);
        setFeedbackFileName(asset.name);
        setFeedbackFileSize(asset.size || null);
      }
    } catch (err) {
      console.error('Error picking feedback file:', err);
    }
  };

  const handleRemoveFeedbackFile = () => {
    setFeedbackFile(null);
    setFeedbackFileName(null);
    setFeedbackFileSize(null);
    setExistingFeedbackUrl(null);
  };

  const totalScore = Object.values(scores).reduce((sum, val) => sum + (parseInt(val, 10) || 0), 0);

  const handleScoreChange = (id: string, val: string, max: number) => {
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
      
      let feedbackUrl = existingFeedbackUrl;
      if (feedbackFile) {
        try {
          feedbackUrl = await evaluatorService.uploadFeedbackFile(assignmentId, feedbackFile);
        } catch (upErr: any) {
          console.error('Feedback file upload failed:', upErr);
          Alert.alert('อัปโหลดไฟล์ไม่สำเร็จ', 'ไม่สามารถอัปโหลดไฟล์ข้อเสนอแนะได้: ' + (upErr?.message || 'กรุณาลองใหม่อีกครั้ง'));
          return;
        }
      }

      const scorePayload: Record<string, number> = {};
      const criteriaPayload: Record<string, string> = {};
      criteriaList.forEach(c => {
        scorePayload[c.id] = parseInt(scores[c.id], 10) || 0;
        criteriaPayload[c.id] = criteriaComments[c.id] || '';
      });

      await evaluatorService.submitPhase1(
        assignmentId,
        scorePayload,
        generalComment,
        criteriaPayload,
        decision || 'accept',
        adminComment,
        feedbackUrl
      );
      if (feedbackUrl) {
        setExistingFeedbackUrl(feedbackUrl);
        setFeedbackFile(null);
      }
      setShowSuccessModal(true);
    } catch (error: any) {
      Alert.alert('เกิดข้อผิดพลาดในการส่งผล', error.message || 'ไม่สามารถบันทึกผลการประเมินได้');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (readOnly) {
      Alert.alert('โหมดดูอย่างเดียว', 'บทความนี้ได้รับการประเมินเรียบร้อยแล้ว');
      return;
    }
    if (!assignmentId) {
      Alert.alert('ข้อผิดพลาด', 'ไม่พบรหัสการมอบหมายงาน (Assignment ID)');
      return;
    }
    
    // ตรวจสอบว่ากรอกคะแนนครบทุกหัวข้อหรือไม่
    const unscoredCriteria = criteriaList.filter(c => scores[c.id] === undefined || scores[c.id] === '');
    if (unscoredCriteria.length > 0) {
      Alert.alert('ข้อมูลไม่ครบถ้วน', `กรุณากรอกคะแนนให้ครบทุกหัวข้อ (ยังไม่ได้กรอก : ${unscoredCriteria[0].label})`);
      return;
    }

    if (!decision) {
      Alert.alert('ข้อมูลไม่ครบถ้วน', 'กรุณาเลือกผลการตัดสินใจในส่วน "จุดตัดสินใจ (Decision)"');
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
      style={isWeb ? { height: windowHeight, backgroundColor: '#F8FAFC' } : { flex: 1, backgroundColor: '#F8FAFC' }} 
      edges={['top']}
    >
      {/* Confirmation Modal */}
      <Modal visible={showConfirmModal} transparent animationType="fade" onRequestClose={() => setShowConfirmModal(false)}>
        <View className="flex-1 bg-black/60 items-center justify-center px-8">
          <View className="bg-white w-full rounded-[40px] overflow-hidden p-10">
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
                <T.Title color="white">บันทึกทับข้อมูลเดิม</T.Title>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setShowConfirmModal(false)}
                className="w-full py-5 bg-slate-100 rounded-[24px] items-center"
              >
                <T.Title className="text-slate-500">ยกเลิก</T.Title>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Success Modal */}
      <Modal visible={showSuccessModal} transparent animationType="fade" onRequestClose={() => {}}>
        <View className="flex-1 bg-black/60 items-center justify-center px-8" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <View 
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
              <T.Headline className="text-2xl text-center text-slate-800 mb-2" style={{ textAlign: 'center', marginBottom: 8 }}>ส่งผลการประเมินสำเร็จ</T.Headline>
              <T.ThaiBody className="text-center text-slate-400 leading-relaxed mb-1" style={{ fontFamily: 'Sarabun_400Regular', textAlign: 'center', marginBottom: 4 }}>
                บันทึกผลการประเมินสำหรับบทความ
              </T.ThaiBody>
              <T.Headline className="text-sm text-center text-emerald-600 font-bold mb-4" style={{ fontFamily: 'Sarabun_700Bold', textAlign: 'center', color: '#059669', marginBottom: 16 }}>
                {paperId}
              </T.Headline>
              <T.ThaiBody className="text-center text-slate-400 leading-relaxed" style={{ fontFamily: 'Sarabun_400Regular', textAlign: 'center' }}>
                บันทึกผลการประเมินเรียบร้อยแล้ว
              </T.ThaiBody>
            </View>

            <View style={{ width: '100%', marginTop: 8 }}>
              <TouchableOpacity
                onPress={() => {
                  setShowSuccessModal(false);
                  setTimeout(() => {
                    navigation.navigate('Phase1Assignments');
                  }, 100);
                }}
                className="w-full py-5 rounded-[24px] items-center shadow-lg shadow-green-200"
                style={{ backgroundColor: '#5A9E3A', width: '100%', borderRadius: 24, paddingVertical: 18, alignItems: 'center' }}
              >
                <T.Title color="white" style={{ color: '#FFFFFF' }}>กลับไปหน้ารายการบทความ</T.Title>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Standardized Header: Paper ID & Title (Matches evaluation reader header) */}
      <AppHeader
        title={paperId}
        subtitle={readOnly ? "Evaluation Summary (View Only)" : title}
        leftAction={{
          icon: ChevronLeft,
          onPress: () => navigation.goBack()
        }}
        rightAction={{
          icon: Eye,
          onPress: () => navigation.goBack(),
          accessibilityLabel: 'View document'
        }}
      />

      {isLoadingData ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={Colors.accent} />
          <T.Body className="text-slate-400 mt-3">กำลังโหลดข้อมูลการประเมิน...</T.Body>
        </View>
      ) : (
        <ScrollView 
          className="flex-1" 
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16, paddingBottom: 120 }} 
          showsVerticalScrollIndicator={isWeb}
          style={{ flex: 1, backgroundColor: '#F8FAFC' }}
        >
          {/* ReadOnly Alert Banner */}
          {readOnly && (
            <View className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-5 flex-row items-center gap-3">
              <AlertCircle size={20} color="#D97706" />
              <View className="flex-1">
                <T.Headline className="text-amber-800 text-xs font-bold">โหมดดูข้อมูลเท่านั้น (Read-Only)</T.Headline>
                <T.Body className="text-amber-700 text-xs mt-0.5">บทความนี้ได้รับการบันทึกผลการประเมินเรียบร้อยแล้ว</T.Body>
              </View>
            </View>
          )}

          {/* Section Header: Assessment Form Title in page body */}
          <View className="bg-white rounded-3xl p-5 mb-6 border border-slate-100 shadow-sm flex-row items-center justify-between">
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View className="w-11 h-11 rounded-2xl bg-emerald-100 items-center justify-center shrink-0">
                <Edit3 size={20} color="#059669" />
              </View>
              <View className="flex-1 min-w-0">
                <T.Headline className="text-slate-800 text-[15px] font-bold">
                  {readOnly ? 'ผลการประเมิน (Phase 1)' : 'แบบฟอร์มการประเมิน (Phase 1)'}
                </T.Headline>
                <T.Body className="text-slate-400 text-xs mt-0.5" numberOfLines={1}>
                  {readOnly ? 'ข้อมูลการประเมินที่บันทึกไว้ในระบบ' : 'กรุณาให้คะแนนและระบุผลการพิจารณา'}
                </T.Body>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
              className="px-3.5 py-2 bg-slate-100 rounded-xl border border-slate-200 flex-row items-center gap-1.5 shrink-0"
            >
              <Eye size={13} color="#475569" />
              <T.Label className="text-slate-700 text-xs font-bold">ดูเอกสาร</T.Label>
            </TouchableOpacity>
          </View>

          {/* 1. Score Summary Banner */}
          <View
            style={{
              borderRadius: 24,
              overflow: 'hidden',
              marginBottom: 24,
              borderWidth: 1,
              borderColor: '#C7EABB',
              backgroundColor: '#EEFBE7',
              shadowColor: '#5A9E3A',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.08,
              shadowRadius: 8,
              elevation: 2,
            }}
          >
            <LinearGradient
              colors={['#EEFBE7', '#D6F5C9']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                paddingHorizontal: 20,
                paddingVertical: 18,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View className="flex-1 pr-2">
                <T.Label color="#2D6B1A" className="mb-1 font-bold text-xs">TOTAL SCORE</T.Label>
                <View className="flex-row items-baseline gap-1">
                  <T.Display color="#2D6B1A" className="text-3xl sm:text-4xl md:text-5xl font-black">{totalScore}</T.Display>
                  <T.Display color="#5A9E3A" className="text-lg sm:text-xl font-bold">/100</T.Display>
                </View>
              </View>
              <View
                className={`px-3 py-2.5 sm:px-4 sm:py-3.5 rounded-2xl border items-center justify-center shadow-xs shrink-0 ${totalScore === 0 ? 'bg-white border-slate-100' :
                    totalScore >= 80 ? 'bg-emerald-50 border-emerald-100' :
                      totalScore >= 50 ? 'bg-amber-50 border-amber-100' :
                        'bg-rose-50 border-rose-100'
                  }`}
                style={{ minWidth: 110, maxWidth: 140 }}
              >
                <View className={`w-8 h-8 rounded-full items-center justify-center mb-1 border ${totalScore === 0 ? 'bg-slate-50 border-slate-100' :
                    totalScore >= 80 ? 'bg-emerald-100 border-emerald-200' :
                      totalScore >= 50 ? 'bg-amber-100 border-amber-200' :
                        'bg-rose-100 border-rose-200'
                  }`}>
                  {totalScore === 0 ? <AlertCircle size={18} color="#94A3B8" /> :
                    totalScore >= 80 ? <CheckCircle2 size={18} color="#059669" /> :
                      totalScore >= 50 ? <FileDiff size={18} color="#D97706" /> :
                        <X size={18} color="#E11D48" />}
                </View>
                <T.Label
                  className="text-center text-[11px] font-semibold leading-tight"
                  color={
                    totalScore === 0 ? '#94A3B8' :
                      totalScore >= 80 ? '#059669' :
                        totalScore >= 50 ? '#D97706' :
                          '#E11D48'
                  }
                  numberOfLines={2}
                >
                  {totalScore === 0 ? 'ยังไม่ได้ประเมิน' :
                    totalScore >= 80 ? 'แนะนำ : ผ่าน (Accept)' :
                      totalScore >= 50 ? 'แนะนำ : แก้ไข (Revision)' :
                        'แนะนำ : ไม่ผ่าน (Reject)'}
                </T.Label>
              </View>
            </LinearGradient>
          </View>

          {/* 2. Criteria Section */}
          <View className="flex-row items-center gap-3 mb-6 ml-2">
            <View className="w-8 h-8 rounded-xl bg-green-100 items-center justify-center">
              <BookOpen size={16} color={Colors.accent} />
            </View>
            <T.Headline className="text-slate-800 font-bold">เกณฑ์การคัดเลือก (Criteria)</T.Headline>
          </View>

          <View className="space-y-6 mb-8">
            {criteriaList.map((c) => {
              const currentVal = scores[c.id] !== undefined ? scores[c.id] : '';
              return (
                <View key={c.id} className="bg-white p-5 rounded-[28px] border border-slate-200/90 mb-5 shadow-xs">
                  <View className="flex-row justify-between items-start mb-4">
                    <View className="flex-1 pr-3">
                      <T.Headline className="text-slate-800 text-[15px] font-bold leading-snug">{c.label}</T.Headline>
                      <T.Body color="#64748B" className="mt-1 text-[13px] leading-relaxed">{c.desc}</T.Body>
                    </View>

                    {/* Score Input Box with Max Pill */}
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

                  <View className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-3.5">
                    <TextInput
                      multiline
                      placeholder={readOnly ? 'ไม่มีข้อเสนอแนะรายหัวข้อ' : 'พิมพ์ข้อเสนอแนะรายหัวข้อ (ถ้ามี)...'}
                      placeholderTextColor="#94A3B8"
                      editable={!readOnly}
                      value={criteriaComments[c.id] || ''}
                      onChangeText={(text) => setCriteriaComments(prev => ({ ...prev, [c.id]: text }))}
                      className="text-[13px] text-slate-700 min-h-[50px] p-0"
                      style={{ fontFamily: 'Sarabun_400Regular', textAlignVertical: 'top', opacity: readOnly ? 0.7 : 1 }}
                    />
                  </View>
                </View>
              );
            })}
          </View>

          <View className="h-px bg-slate-100 w-full my-8" />

          {/* 3. Decision Section (3 Choices matching Web App) */}
          <View className="flex-row items-center gap-3 mb-6 ml-2">
            <View className="w-8 h-8 rounded-xl bg-green-100 items-center justify-center">
              <Scale size={16} color={Colors.accent} />
            </View>
            <View>
              <T.Headline className="text-slate-800 font-bold">จุดตัดสินใจ (Decision)</T.Headline>
              <T.Body className="text-slate-400 text-xs">แตะเพื่อเลือกผลการพิจารณาบทความ</T.Body>
            </View>
          </View>

          <View className="mb-8">
            <DecisionCard
              label="Accept (ผ่าน)"
              desc="ไม่ต้องแก้ไขสาระสำคัญ"
              selected={decision === 'accept'}
              theme="emerald"
              onClick={() => !readOnly && setDecision('accept')}
              readOnly={readOnly}
            />
            <DecisionCard
              label="Revision (ตอบรับแบบมีเงื่อนไข)"
              desc="แก้ไขตามข้อเสนอแนะเพื่อขอดูซ้ำ"
              selected={decision === 'revision' || decision === 'minor_revision' || decision === 'major_revision'}
              theme="amber"
              onClick={() => !readOnly && setDecision('revision')}
              readOnly={readOnly}
            />
            <DecisionCard
              label="Reject (ไม่ผ่าน)"
              desc="เนื้อหาไม่ตรงตามเกณฑ์หรือไม่สมบูรณ์"
              selected={decision === 'reject'}
              theme="rose"
              onClick={() => !readOnly && setDecision('reject')}
              readOnly={readOnly}
            />
          </View>

          <View className="h-px bg-slate-100 w-full my-8" />

          {/* 4. Overall Comments to Author */}
          <View className="flex-row items-center gap-3 mb-6 ml-2">
            <View className="w-8 h-8 rounded-xl bg-green-100 items-center justify-center">
              <PenLine size={16} color={Colors.accent} />
            </View>
            <T.Headline className="text-slate-800 font-bold">ข้อเสนอแนะภาพรวม (สำหรับผู้นิพนธ์)</T.Headline>
          </View>

          <View className="bg-white border border-slate-200 rounded-[28px] p-5 shadow-xs mb-8">
            <TextInput
              multiline
              placeholder={readOnly ? 'ไม่มีข้อเสนอแนะภาพรวม' : 'พิมพ์ข้อคิดเห็นหรือข้อเสนอแนะเพิ่มเติมเพื่อส่งต่อให้ผู้นิพนธ์...'}
              placeholderTextColor="#94A3B8"
              editable={!readOnly}
              value={generalComment}
              onChangeText={setGeneralComment}
              className="text-sm text-slate-700 min-h-[110px] p-0"
              style={{ fontFamily: 'Sarabun_400Regular', textAlignVertical: 'top', opacity: readOnly ? 0.7 : 1 }}
            />
          </View>

          {/* 5. Secret Comments to Admin */}
          <View className="flex-row items-center gap-3 mb-6 ml-2">
            <View className="w-8 h-8 rounded-xl bg-purple-100 items-center justify-center">
              <ShieldCheck size={16} color="#7C3AED" />
            </View>
            <View className="flex-1">
              <T.Headline className="text-slate-800 font-bold">ข้อเสนอแนะสำหรับฝ่ายจัดงาน (Admin Only)</T.Headline>
              <T.Body className="text-slate-400 text-xs mt-0.5">ผู้นิพนธ์จะไม่เห็นข้อความในส่วนนี้</T.Body>
            </View>
          </View>

          <View className="bg-white border border-slate-200 rounded-[28px] p-5 shadow-xs mb-8">
            <TextInput
              multiline
              placeholder={readOnly ? 'ไม่มีข้อความถึงฝ่ายจัดงาน' : 'พิมพ์ข้อความลับถึงคณะกรรมการหรือฝ่ายจัดงาน...'}
              placeholderTextColor="#94A3B8"
              editable={!readOnly}
              value={adminComment}
              onChangeText={setAdminComment}
              className="text-sm text-slate-700 min-h-[80px] p-0"
              style={{ fontFamily: 'Sarabun_400Regular', textAlignVertical: 'top', opacity: readOnly ? 0.7 : 1 }}
            />
          </View>

          {/* 6. Feedback Attachment Upload */}
          <View className="flex-row items-center gap-3 mb-6 ml-2">
            <View className="w-8 h-8 rounded-xl bg-green-100 items-center justify-center">
              <Paperclip size={16} color={Colors.accent} />
            </View>
            <View className="flex-1">
              <T.Headline className="text-slate-800 font-bold">แนบไฟล์ข้อเสนอแนะเพิ่มเติม (ถ้ามี)</T.Headline>
              <T.Body className="text-slate-400 text-xs mt-0.5">ไฟล์บทความที่มีการ Track Changes หรือเขียนคอมเมนต์</T.Body>
            </View>
          </View>

          <View className="mb-10">
            {feedbackFile ? (
              <View className="bg-emerald-50 border border-emerald-200 rounded-[24px] p-5 flex-row items-center justify-between">
                <View className="flex-row items-center gap-3 flex-1 pr-3">
                  <View className="w-12 h-12 rounded-2xl bg-emerald-100 items-center justify-center">
                    <FileText size={20} color="#059669" />
                  </View>
                  <View className="flex-1">
                    <T.Headline className="text-slate-800 text-sm font-bold truncate" numberOfLines={1}>
                      {feedbackFileName}
                    </T.Headline>
                    <T.Body className="text-slate-400 text-xs mt-0.5">
                      {feedbackFileSize ? `${(feedbackFileSize / 1024 / 1024).toFixed(2)} MB` : 'พร้อมอัปโหลด'}
                    </T.Body>
                  </View>
                </View>
                {!readOnly && (
                  <TouchableOpacity
                    onPress={handleRemoveFeedbackFile}
                    className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 items-center justify-center"
                    activeOpacity={0.7}
                  >
                    <Trash2 size={18} color="#EF4444" />
                  </TouchableOpacity>
                )}
              </View>
            ) : existingFeedbackUrl ? (
              <View className="bg-slate-50 border border-slate-200 rounded-[24px] p-5 flex-row items-center justify-between">
                <View className="flex-row items-center gap-3 flex-1 pr-3">
                  <View className="w-12 h-12 rounded-2xl bg-slate-200 items-center justify-center">
                    <FileText size={20} color="#475569" />
                  </View>
                  <View className="flex-1">
                    <T.Headline className="text-slate-800 text-sm font-bold truncate" numberOfLines={1}>
                      ไฟล์ข้อเสนอแนะที่บันทึกไว้
                    </T.Headline>
                    <TouchableOpacity onPress={() => Linking.openURL(existingFeedbackUrl!)}>
                      <T.Body className="text-emerald-600 text-xs font-semibold mt-0.5">
                        คลิกเพื่อดาวน์โหลด / ดูไฟล์
                      </T.Body>
                    </TouchableOpacity>
                  </View>
                </View>
                {!readOnly && (
                  <TouchableOpacity
                    onPress={handlePickFeedbackFile}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 items-center justify-center"
                    activeOpacity={0.7}
                  >
                    <T.Label className="text-slate-600 text-xs font-semibold">เปลี่ยนไฟล์</T.Label>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <TouchableOpacity
                onPress={handlePickFeedbackFile}
                disabled={readOnly}
                activeOpacity={0.7}
                className="bg-emerald-50/40 border-2 border-dashed border-emerald-300 rounded-[28px] p-8 items-center justify-center"
                style={{ opacity: readOnly ? 0.6 : 1 }}
              >
                <View className="w-16 h-16 rounded-full bg-emerald-100/80 items-center justify-center mb-3">
                  <UploadCloud size={28} color="#059669" />
                </View>
                <T.Headline className="text-emerald-800 text-sm font-bold mb-1">
                  {readOnly ? 'ไม่มีไฟล์ข้อเสนอแนะ' : 'คลิกเพื่อเลือกไฟล์ข้อเสนอแนะ'}
                </T.Headline>
                {!readOnly && (
                  <T.Body className="text-slate-400 text-xs">
                    รองรับ PDF, Word, ZIP (สูงสุด 10MB)
                  </T.Body>
                )}
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      )}

      {/* Footer Button with Safe Insets for Android Navigation Bar */}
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
              <ActivityIndicator color="#2D6B1A" size="small" />
            ) : (
              <>
                <Send size={18} color="#2D6B1A" />
                <T.Label color="#2D6B1A" className="font-bold text-[15px]" style={{ fontFamily: 'Sarabun_700Bold' }}>
                  {isEdit ? 'ยืนยันการแก้ไขผลการประเมิน' : 'ส่งผลการประเมิน'}
                </T.Label>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

// Clean, Modern, High-Visibility Decision Card
interface DecisionCardProps {
  label: string;
  desc: string;
  selected: boolean;
  theme: 'emerald' | 'amber' | 'rose';
  onClick: () => void;
  readOnly: boolean;
}

const themeStyles = {
  emerald: {
    selectedBg: '#F0FDF4',
    selectedBorder: '#16A34A',
    activeColor: '#15803D',
    radioActive: '#16A34A',
  },
  amber: {
    selectedBg: '#FFFBEB',
    selectedBorder: '#F59E0B',
    activeColor: '#B45309',
    radioActive: '#F59E0B',
  },
  rose: {
    selectedBg: '#FEF2F2',
    selectedBorder: '#DC2626',
    activeColor: '#B91C1C',
    radioActive: '#DC2626',
  },
};

const DecisionCard = ({ label, desc, selected, theme, onClick, readOnly }: DecisionCardProps) => {
  const currentTheme = themeStyles[theme];

  return (
    <TouchableOpacity
      onPress={onClick}
      activeOpacity={readOnly ? 1 : 0.7}
      style={{
        backgroundColor: selected ? currentTheme.selectedBg : '#FFFFFF',
        borderColor: selected ? currentTheme.selectedBorder : '#E7E5E4',
        borderWidth: selected ? 2 : 1.5,
        borderRadius: 24,
        paddingHorizontal: 20,
        paddingVertical: 18,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
        opacity: readOnly && !selected ? 0.45 : 1,
        shadowColor: selected ? currentTheme.activeColor : '#000',
        shadowOffset: { width: 0, height: selected ? 3 : 1 },
        shadowOpacity: selected ? 0.08 : 0.03,
        shadowRadius: selected ? 6 : 2,
        elevation: selected ? 2 : 1,
      }}
    >
      {/* Radio Circle Indicator (Matches Web App Radio) */}
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 12,
          borderWidth: 2,
          borderColor: selected ? currentTheme.radioActive : '#D6D3D1',
          backgroundColor: '#FFFFFF',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 16,
          flexShrink: 0,
        }}
      >
        {selected && (
          <View
            style={{
              width: 12,
              height: 12,
              borderRadius: 6,
              backgroundColor: currentTheme.radioActive,
            }}
          />
        )}
      </View>

      {/* Label and Description */}
      <View style={{ flex: 1 }}>
        <T.Headline 
          style={{ 
            fontSize: 15, 
            fontWeight: '700',
            color: selected ? currentTheme.activeColor : '#292524',
            marginBottom: 3,
            fontFamily: 'Sarabun_700Bold'
          }}
        >
          {label}
        </T.Headline>
        <T.Body 
          style={{ 
            fontSize: 12, 
            color: selected ? '#57534E' : '#78716C',
            fontFamily: 'Sarabun_400Regular',
            lineHeight: 18
          }}
        >
          {desc}
        </T.Body>
      </View>
    </TouchableOpacity>
  );
};
