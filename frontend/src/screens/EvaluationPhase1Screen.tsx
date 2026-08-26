import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Platform, Alert, ActivityIndicator, Linking, Keyboard, Modal, useWindowDimensions, Image } from 'react-native';
import { ChevronLeft, FileText, Edit, AlertCircle, X, Scale, Send, Download, BookOpen, Clock, FileDiff, CheckCircle2, UploadCloud, Paperclip, Trash2, PenLine, ExternalLink, Image as ImageIcon, FolderArchive, Archive, Eye, Maximize2, Layers, ShieldCheck } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInRight, FadeInUp } from 'react-native-reanimated';
import * as DocumentPicker from 'expo-document-picker';
import { evaluatorService } from '../services/evaluatorService';
import { T } from '../components/Typography';
import { Colors } from '../theme/tokens';
import { WebView } from 'react-native-webview';
import { LinearGradient } from 'expo-linear-gradient';
import { AppHeader } from '../components/AppHeader';

export default function EvaluationPhase1Screen({ navigation, route }: any) {
  const { paperId = 'CS-000', assignmentId, title = 'Untitled Article', pdfUrl: initialPdfUrl, docxUrl: initialDocxUrl, readOnly = false, authorName, authorUni } = (route.params || {}) as any;

  const [pdfUrl, setPdfUrl] = useState<string | null>(initialPdfUrl || null);
  const [docxUrl, setDocxUrl] = useState<string | null>(initialDocxUrl || null);

  const [activeTab, setActiveTab] = useState('doc');
  const [scores, setScores] = useState({ significance: '', methodology: '', results: '', clarity: '' });
  const [criteriaComments, setCriteriaComments] = useState({ significance: '', methodology: '', results: '', clarity: '' });
  const [decision, setDecision] = useState('');
  const [generalComment, setGeneralComment] = useState('');
  const [adminComment, setAdminComment] = useState('');

  // Feedback File state
  const [feedbackFile, setFeedbackFile] = useState<any | null>(null);
  const [feedbackFileName, setFeedbackFileName] = useState<string | null>(null);
  const [feedbackFileSize, setFeedbackFileSize] = useState<number | null>(null);
  const [existingFeedbackUrl, setExistingFeedbackUrl] = useState<string | null>(null);

  // Supplementary Files from Author (.png, .jpg, .zip, etc.)
  const [supplementaryFiles, setSupplementaryFiles] = useState<Array<{ name: string; url: string; type: 'image' | 'zip' | 'other' }>>([]);
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<{ name: string; url: string } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingWord, setIsDownloadingWord] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);

  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [isLoadingViewer, setIsLoadingViewer] = useState(false);
  const [viewerError, setViewerError] = useState<string | null>(null);

  // Word inline viewer state
  const [docxViewerUrl, setDocxViewerUrl] = useState<string | null>(null);
  const [isLoadingDocxViewer, setIsLoadingDocxViewer] = useState(false);
  const [docxViewerError, setDocxViewerError] = useState<string | null>(null);
  const [wordViewerEngine, setWordViewerEngine] = useState<'office' | 'google'>('office');

  const [hasRequestedView, setHasRequestedView] = useState(false);
  const [resolvedFileUrl, setResolvedFileUrl] = useState<string | null>(null);
  const [resolvedDocxUrl, setResolvedDocxUrl] = useState<string | null>(null);
  const [isResolvingUrl, setIsResolvingUrl] = useState(false);
  // แท็บภายใน card เอกสาร: 'pdf' = ดู PDF | 'word' = ตัวเลือก Word
  const [docViewTab, setDocViewTab] = useState<'pdf' | 'word'>('pdf');

  // 💡 ดึงค่าความสูงของหน้าต่างและเช็กแพลตฟอร์ม
  const { height: windowHeight } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';

  // ตรวจสอบชนิดไฟล์
  const getFileType = (url: string): 'pdf' | 'docx' | 'unknown' => {
    if (!url) return 'unknown';
    const lower = url.toLowerCase();
    if (lower.includes('.pdf')) return 'pdf';
    if (lower.includes('.docx') || lower.includes('.doc')) return 'docx';
    return 'unknown';
  };

  // ฟังก์ชันหา URL ล่าสุด (Signed URL) และแคชไว้สำหรับ PDF
  const resolveFileUrl = async (): Promise<string> => {
    if (resolvedFileUrl) return resolvedFileUrl;
    if (!pdfUrl) throw new Error('ไม่พบ URL ของไฟล์ PDF');
    const url = pdfUrl.startsWith('http')
      ? pdfUrl
      : await evaluatorService.getPaperSignedUrl(pdfUrl);
    setResolvedFileUrl(url);
    return url;
  };

  // ฟังก์ชันหา URL ล่าสุด (Signed URL) และแคชไว้สำหรับ Word
  const resolveDocxUrl = async (): Promise<string> => {
    if (resolvedDocxUrl) return resolvedDocxUrl;
    if (!docxUrl) throw new Error('ไม่พบ URL ของไฟล์ Word');
    const url = docxUrl.startsWith('http')
      ? docxUrl
      : await evaluatorService.getPaperSignedUrl(docxUrl);
    setResolvedDocxUrl(url);
    return url;
  };

  // ฟังก์ชันเปิดไฟล์ DOCX ใน Viewer ภายนอก (ผ่าน Linking.openURL เพื่อเลี่ยงปัญหา auto-download ใน WebView/iframe)
  const openDocxExternal = async (mode: 'google' | 'office') => {
    try {
      setIsResolvingUrl(true);
      const url = await resolveDocxUrl();
      
      const targetUrl = mode === 'google'
        ? `https://docs.google.com/viewer?url=${encodeURIComponent(url)}`
        : `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(url)}`;
      
      await Linking.openURL(targetUrl);
    } catch (e) {
      Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถเปิดเอกสารได้');
    } finally {
      setIsResolvingUrl(false);
    }
  };

  // โหลด URL สำหรับ Viewer (Signed URL) - ถูกเรียกแบบ Lazy Load เมื่อผู้ใช้กดเปิดเอกสาร PDF
  const loadViewerUrl = async () => {
    if (!pdfUrl) return;
    try {
      setIsLoadingViewer(true);
      setViewerError(null);

      const resolvedUrl = await resolveFileUrl();
      const fileType = getFileType(pdfUrl);

      // 💡 จุดแก้ไข: ถ้าเป็น PDF บน Web/iOS ให้ใช้ URL ตรงๆ
      // แต่ถ้าเป็นไฟล์ชนิดอื่น (รวมถึง Word) ให้บังคับเปิดผ่าน Google Docs Viewer เสมอ
      if (fileType === 'pdf' && (isWeb || Platform.OS === 'ios')) {
        setViewerUrl(resolvedUrl);
      } else {
        setViewerUrl(`https://docs.google.com/viewer?embedded=true&url=${encodeURIComponent(resolvedUrl)}`);
      }
    } catch (e: any) {
      console.error('Error loading viewer URL:', e);
      setViewerError(e?.message || 'ไม่สามารถโหลดไฟล์เอกสารได้');
    } finally {
      setIsLoadingViewer(false);
    }
  };

  // โหลด URL สำหรับ Word Viewer (Office Online Embed หรือ Google Docs Viewer)
  const loadDocxViewerUrl = async (engine: 'office' | 'google' = wordViewerEngine) => {
    if (!docxUrl) return;
    try {
      setIsLoadingDocxViewer(true);
      setDocxViewerError(null);

      const resolvedUrl = await resolveDocxUrl();
      if (engine === 'office') {
        setDocxViewerUrl(`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(resolvedUrl)}`);
      } else {
        setDocxViewerUrl(`https://docs.google.com/viewer?embedded=true&url=${encodeURIComponent(resolvedUrl)}`);
      }
    } catch (e: any) {
      console.error('Error loading docx viewer URL:', e);
      setDocxViewerError(e?.message || 'ไม่สามารถโหลดไฟล์ Word ได้');
    } finally {
      setIsLoadingDocxViewer(false);
    }
  };

  useEffect(() => {
    if (assignmentId) {
      loadExistingEvaluation();
    }
  }, [assignmentId]);

  useEffect(() => {
    if (pdfUrl && activeTab === 'doc' && docViewTab === 'pdf' && !viewerUrl && !isLoadingViewer && !viewerError) {
      loadViewerUrl();
    }
  }, [pdfUrl, activeTab, docViewTab, viewerUrl]);

  useEffect(() => {
    if (docxUrl && activeTab === 'doc' && docViewTab === 'word' && !docxViewerUrl && !isLoadingDocxViewer && !docxViewerError) {
      loadDocxViewerUrl(wordViewerEngine);
    }
  }, [docxUrl, activeTab, docViewTab, docxViewerUrl, wordViewerEngine]);

  const loadExistingEvaluation = async () => {
    try {
      const data = await evaluatorService.fetchEvaluationDetail(assignmentId);
      if (data) {
        // Parse supplementary files from papers.file_url
        if (data.papers) {
          if (!pdfUrl && data.papers.pdf_url) setPdfUrl(data.papers.pdf_url);
          if (!docxUrl && data.papers.docx_url) setDocxUrl(data.papers.docx_url);

          const rawFileUrlStr = data.papers.file_url || '';
          const allUrls = rawFileUrlStr.split(',').map((u: string) => u.trim()).filter(Boolean);
          const suppList: Array<{ name: string; url: string; type: 'image' | 'zip' | 'other' }> = [];

          for (const rawUrl of allUrls) {
            let fileName = '';
            try {
              const urlObj = new URL(rawUrl);
              const nameParam = urlObj.searchParams.get('name');
              if (nameParam) {
                fileName = decodeURIComponent(nameParam);
              } else {
                const pathname = urlObj.pathname;
                const lastPart = pathname.split('/').pop() || '';
                fileName = decodeURIComponent(lastPart).replace(/^submission_\d+_/, '');
              }
            } catch {
              fileName = rawUrl.split('/').pop()?.split('?')[0] || 'file';
            }

            const lower = fileName.toLowerCase();
            const isPdf = lower.endsWith('.pdf');
            const isWord = lower.endsWith('.doc') || lower.endsWith('.docx');

            if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.webp') || lower.endsWith('.gif')) {
              suppList.push({ name: fileName, url: rawUrl, type: 'image' });
            } else if (lower.endsWith('.zip') || lower.endsWith('.rar') || lower.endsWith('.7z')) {
              suppList.push({ name: fileName, url: rawUrl, type: 'zip' });
            } else if (!isPdf && !isWord) {
              suppList.push({ name: fileName, url: rawUrl, type: 'other' });
            }
          }
          setSupplementaryFiles(suppList);
        }

        if (data.status === 'completed') {
          setIsEdit(true);

          // Populate scores regardless of readOnly status if data exists
          setScores({
            significance: (data.score_significance || 0).toString(),
            methodology: (data.score_methodology || 0).toString(),
            results: (data.score_results || 0).toString(),
            clarity: (data.score_clarity || 0).toString(),
          });
          setCriteriaComments({
            significance: data.comment_signifinance || '',
            methodology: data.comment_methodology || '',
            results: data.comment_results || '',
            clarity: data.comment_clarity || '',
          });
          setDecision(data.decision || '');
          setGeneralComment(data.comments_to_author || '');
          setAdminComment(data.comments_to_admin || '');
          if (data.feedback_file_url) {
            setExistingFeedbackUrl(data.feedback_file_url);
          }
        }
      }
    } catch (e) {
      console.log('No existing evaluation found or error:', e);
    }
  };

  const handleOpenSuppFile = async (item: { name: string; url: string; type: 'image' | 'zip' | 'other' }) => {
    try {
      let finalUrl = item.url;
      if (!finalUrl.startsWith('http')) {
        finalUrl = await evaluatorService.getPaperSignedUrl(item.url);
      }
      if (item.type === 'image') {
        setSelectedPreviewImage({ name: item.name, url: finalUrl });
      } else {
        Linking.openURL(finalUrl);
      }
    } catch (err) {
      Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถเปิดไฟล์ได้');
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

  const criteriaList = [
    { id: 'significance', key: 'sig', label: '1. ความสำคัญของปัญหา', max: 10, desc: 'ความชัดเจนของวัตถุประสงค์และความสำคัญของงานวิจัย' },
    { id: 'methodology', key: 'meth', label: '2. ระเบียบวิธีวิจัย', max: 30, desc: 'ความถูกต้องของขั้นตอนการดำเนินงานและเครื่องมือ' },
    { id: 'results', key: 'res', label: '3. ผลการทดลอง/สรุปผล', max: 40, desc: 'ความน่าเชื่อถือของข้อมูลและการสรุปผลการวิจัย' },
    { id: 'clarity', key: 'cla', label: '4. การเขียนและอ้างอิง', max: 20, desc: 'ความถูกต้องทางภาษาและการอ้างอิงตามมาตรฐาน' }
  ];

  const totalScore = Object.values(scores).reduce((sum, val) => sum + (parseInt(val) || 0), 0);

  const handleScoreChange = (id: string, val: string, max: number) => {
    let num = parseInt(val);
    if (isNaN(num)) num = 0;
    num = Math.min(max, Math.max(0, num));
    setScores(prev => ({ ...prev, [id]: val === '' ? '' : num.toString() }));
  };

  // ดาวน์โหลด PDF:
  // - ถ้าไฟล์เป็น PDF อยู่แล้ว → เปิด URL ตรงๆ
  // - ถ้าไฟล์เป็น DOCX → เปิดผ่าน Google Docs Viewer (ผู้ใช้สามารถ Save as PDF ได้จาก browser)
  const handleDownloadPdf = async () => {
    if (!pdfUrl) {
      Alert.alert('ไม่พบไฟล์', 'ไม่มีไฟล์ PDF สำหรับบทความนี้');
      return;
    }
    try {
      setIsDownloadingPdf(true);
      const url = await resolveFileUrl();
      const fileType = getFileType(pdfUrl);
      if (fileType === 'pdf') {
        // ไฟล์เป็น PDF โดยตรง → เปิด/ดาวน์โหลดได้เลย
        Linking.openURL(url);
      } else {
        // ไฟล์เป็น DOCX → เปิดผ่าน Google Docs Viewer เพื่อดูและบันทึกเป็น PDF
        Linking.openURL(`https://docs.google.com/viewer?url=${encodeURIComponent(url)}`);
      }
    } catch (error) {
      Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถเปิดไฟล์ได้');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  // ดาวน์โหลด Word:
  // - ถ้าไฟล์เป็น DOCX อยู่แล้ว → บน Web ใช้ <a download> เพื่อ trigger download dialog ทันที
  //                              → บน Native ใช้ Linking.openURL
  // - ถ้าไฟล์เป็น PDF → เปิดผ่าน Office Online เพื่อเปิดในรูปแบบ Word
  const handleDownloadWord = async () => {
    if (!docxUrl) {
      Alert.alert('ไม่พบไฟล์', 'ไม่มีไฟล์ Word สำหรับบทความนี้');
      return;
    }
    try {
      setIsDownloadingWord(true);
      const url = await resolveDocxUrl();
      const fileType = getFileType(docxUrl);
      if (fileType === 'docx') {
        if (Platform.OS === 'web') {
          // บน Web: สร้าง <a download> เพื่อ trigger browser download bar ทันที
          const link = document.createElement('a');
          link.href = url;
          link.download = `${paperId}.docx`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } else {
          // บน Native: เปิด URL ตรงๆ ระบบจะจัดการดาวน์โหลด
          Linking.openURL(url);
        }
      } else {
        // ไฟล์เป็น PDF → เปิดผ่าน Office Online
        Linking.openURL(`https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(url)}`);
      }
    } catch (error) {
      Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถเปิดไฟล์ได้');
    } finally {
      setIsDownloadingWord(false);
    }
  };

  const performSubmit = async () => {
    try {
      setIsSubmitting(true);
      
      let feedbackUrl = existingFeedbackUrl;
      if (feedbackFile) {
        try {
          feedbackUrl = await evaluatorService.uploadFeedbackFile(assignmentId, feedbackFile);
        } catch (upErr) {
          console.warn('Feedback file upload failed, continue submitting:', upErr);
        }
      }

      const payload = {
        sig: parseInt(scores.significance) || 0,
        meth: parseInt(scores.methodology) || 0,
        res: parseInt(scores.results) || 0,
        cla: parseInt(scores.clarity) || 0,
      };

      const criteriaPayload = {
        sig: criteriaComments.significance,
        meth: criteriaComments.methodology,
        res: criteriaComments.results,
        cla: criteriaComments.clarity,
      };

      await evaluatorService.submitPhase1(
        assignmentId,
        payload,
        generalComment,
        criteriaPayload,
        decision || 'accept',
        adminComment,
        feedbackUrl
      );
      setShowSuccessModal(true);
    } catch (error: any) {
      Alert.alert('Submission Error', error.message || 'There was a problem submitting your review.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (!assignmentId) {
      Alert.alert('Error', 'Assignment ID is missing.');
      return;
    }
    if (totalScore === 0 || !decision) {
      Alert.alert('ข้อมูลไม่ครบถ้วน', 'กรุณาประเมินคะแนนและเลือกผลการตัดสินใจ');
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
      // 💡 บังคับล็อกความสูงเฉพาะบนเว็บ เพื่อแก้บัค Layout ขยายร่าง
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
                <T.Title color="white">บันทึกทับข้อมูลเดิม</T.Title>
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
      <Modal visible={showSuccessModal} transparent animationType="fade" onRequestClose={() => {}}>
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
                บันทึกผลการประเมินเรียบร้อยแล้ว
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

      {/* Image Preview Lightbox Modal */}
      <Modal visible={!!selectedPreviewImage} transparent animationType="fade" onRequestClose={() => setSelectedPreviewImage(null)}>
        <View className="flex-1 bg-black/90 items-center justify-center p-4">
          <View className="w-full max-w-2xl bg-slate-900 rounded-3xl overflow-hidden border border-slate-700 shadow-2xl">
            <View className="flex-row items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950">
              <View className="flex-1 pr-4">
                <T.Headline className="text-white text-sm font-bold truncate" numberOfLines={1}>
                  {selectedPreviewImage?.name}
                </T.Headline>
              </View>
              <View className="flex-row items-center gap-2">
                <TouchableOpacity
                  onPress={() => selectedPreviewImage?.url && Linking.openURL(selectedPreviewImage.url)}
                  className="px-3 py-1.5 bg-slate-800 rounded-xl flex-row items-center gap-1.5"
                >
                  <Download size={14} color="#94A3B8" />
                  <T.Label className="text-slate-300 text-xs">ดาวน์โหลด</T.Label>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setSelectedPreviewImage(null)}
                  className="w-8 h-8 rounded-full bg-slate-800 items-center justify-center"
                >
                  <X size={18} color="#94A3B8" />
                </TouchableOpacity>
              </View>
            </View>
            
            <View className="p-4 items-center justify-center bg-black min-h-[300px] max-h-[500px]">
              {selectedPreviewImage?.url ? (
                <Image
                  source={{ uri: selectedPreviewImage.url }}
                  style={{ width: '100%', height: 420 }}
                  resizeMode="contain"
                />
              ) : (
                <ActivityIndicator size="large" color="#FFFFFF" />
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Standardized Header */}
      <AppHeader
        title={paperId}
        subtitle={readOnly ? "Evaluation Summary (View Only)" : title}
        leftAction={{
          icon: ChevronLeft,
          onPress: () => navigation.goBack()
        }}
      />

      {/* Tabs */}
      <View className="bg-white px-8 pb-4 pt-4 border-b border-slate-50">
        <View className="flex-row bg-slate-50 p-1 rounded-2xl border border-slate-100">
          <TouchableOpacity
            onPress={() => setActiveTab('doc')}
            className={`flex-1 flex-row items-center justify-center py-2.5 rounded-xl ${activeTab === 'doc' ? 'bg-white shadow-sm' : ''}`}
          >
            <BookOpen size={16} color={activeTab === 'doc' ? Colors.accent : '#94A3B8'} />
            <T.Label className={`ml-2 ${activeTab === 'doc' ? 'text-green-600' : 'text-slate-400'}`}>บทความ</T.Label>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('form')}
            className={`flex-1 flex-row items-center justify-center py-2.5 rounded-xl ${activeTab === 'form' ? 'bg-white shadow-sm' : ''}`}
          >
            <Edit size={16} color={activeTab === 'form' ? Colors.accent : '#94A3B8'} />
            <T.Label className={`ml-2 ${activeTab === 'form' ? 'text-green-600' : 'text-slate-400'}`}>การประเมิน</T.Label>
          </TouchableOpacity>
        </View>
      </View>

      {/* 💡 เปลี่ยนจาก overflow: hidden เป็น flex-1 ธรรมดา */}
      <View className="flex-1">
        
        {/* 💡 ถอด overflowY: 'auto' ออก */}
        <ScrollView 
          className="flex-1" 
          contentContainerStyle={{ paddingHorizontal: 28, paddingBottom: 200 }} 
          showsVerticalScrollIndicator={isWeb}
          style={{ flex: 1 }}
        >
        {activeTab === 'doc' ? (
          <Animated.View entering={FadeInRight.duration(400)} className="pt-8">
            <View className="bg-white rounded-[40px] border border-slate-100 overflow-hidden shadow-xl shadow-slate-100">
              <View className="p-6 bg-slate-50 border-b border-slate-100">
                {/* Row 1: ชื่อและ badge ประเภทไฟล์ */}
                <View className="flex-row items-center gap-3 mb-4">
                  <View className="w-10 h-10 rounded-xl bg-green-100 items-center justify-center">
                    <FileText size={20} color={Colors.accent} />
                  </View>
                  <T.Label color="#334155">ดาวน์โหลดเอกสาร</T.Label>
                </View>
                {/* Row 2: ปุ่มดาวน์โหลด PDF และ Word */}
                {(pdfUrl || docxUrl) && (
                  <View className="flex-row gap-3">
                    {pdfUrl && (
                      <TouchableOpacity
                        onPress={handleDownloadPdf}
                        disabled={isDownloadingPdf || isDownloadingWord}
                        activeOpacity={0.8}
                        className="flex-1 py-2.5 rounded-2xl flex-row items-center justify-center gap-2 shadow-sm"
                        style={{ backgroundColor: '#E11D48' }}
                      >
                        {isDownloadingPdf ? (
                          <ActivityIndicator size="small" color="white" />
                        ) : (
                          <>
                            <Download size={14} color="white" />
                            <T.Label color="white">ดาวน์โหลด PDF</T.Label>
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                    {docxUrl && (
                      <TouchableOpacity
                        onPress={handleDownloadWord}
                        disabled={isDownloadingPdf || isDownloadingWord}
                        activeOpacity={0.8}
                        className="flex-1 py-2.5 rounded-2xl flex-row items-center justify-center gap-2 shadow-sm"
                        style={{ backgroundColor: '#2563EB' }}
                      >
                        {isDownloadingWord ? (
                          <ActivityIndicator size="small" color="white" />
                        ) : (
                          <>
                            <Download size={14} color="white" />
                            <T.Label color="white">ดาวน์โหลด Word</T.Label>
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>

              <View className="p-8">
                <T.Display className="text-slate-800 leading-snug mb-4">{title}</T.Display>


                {!pdfUrl && !docxUrl ? (
                  /* ─── ไม่มีไฟล์เลย ─── */
                  <View className="h-64 bg-slate-50 rounded-[32px] items-center justify-center border-2 border-dashed border-slate-200">
                    <AlertCircle size={40} color="#A2CB8B" className="mb-3 opacity-50" />
                    <T.Body color="#94A3B8">ไม่พบไฟล์เอกสารสำหรับบทความนี้</T.Body>
                  </View>

                ) : (
                  /* ─── Document View Area with PDF / Word sub-tabs ─── */
                  <View>
                    {/* Sub-tab bar: PDF vs Word */}
                    <View className="flex-row bg-slate-100 rounded-2xl p-1 mb-5">
                      <TouchableOpacity
                        onPress={() => setDocViewTab('pdf')}
                        className={`flex-1 flex-row items-center justify-center py-2.5 rounded-xl gap-2 ${
                          docViewTab === 'pdf' ? 'bg-white shadow-sm' : ''
                        }`}
                        activeOpacity={0.7}
                      >
                        <FileText size={14} color={docViewTab === 'pdf' ? '#E11D48' : '#94A3B8'} />
                        <T.Label color={docViewTab === 'pdf' ? '#E11D48' : '#94A3B8'}>PDF</T.Label>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => setDocViewTab('word')}
                        className={`flex-1 flex-row items-center justify-center py-2.5 rounded-xl gap-2 ${
                          docViewTab === 'word' ? 'bg-white shadow-sm' : ''
                        }`}
                        activeOpacity={0.7}
                      >
                        <BookOpen size={14} color={docViewTab === 'word' ? '#2563EB' : '#94A3B8'} />
                        <T.Label color={docViewTab === 'word' ? '#2563EB' : '#94A3B8'}>Word</T.Label>
                      </TouchableOpacity>
                    </View>

                    {docViewTab === 'pdf' ? (
                      /* ─── แท็บ PDF ─── */
                      <View>
                        {!pdfUrl ? (
                          <View className="h-64 bg-slate-50 rounded-[32px] items-center justify-center border-2 border-dashed border-slate-200">
                            <AlertCircle size={40} color="#E11D48" className="mb-3 opacity-50" />
                            <T.Body color="#94A3B8">ไม่พบไฟล์ PDF สำหรับบทความนี้</T.Body>
                          </View>
                        ) : isLoadingViewer ? (
                          <View className="h-[650px] w-full rounded-[32px] items-center justify-center bg-slate-50 border border-slate-100">
                            <ActivityIndicator size="large" color="#E11D48" />
                            <T.Body color="#94A3B8" className="mt-3">กำลังโหลดไฟล์ PDF...</T.Body>
                          </View>
                        ) : viewerError ? (
                          <View className="h-64 bg-rose-50 rounded-[32px] items-center justify-center border-2 border-dashed border-rose-200 p-6">
                            <AlertCircle size={40} color="#F87171" />
                            <T.Body color="#EF4444" className="mt-3 text-center">{viewerError}</T.Body>
                            <TouchableOpacity
                              onPress={() => { setViewerError(null); loadViewerUrl(); }}
                              className="mt-4 px-6 py-2 bg-rose-100 rounded-xl"
                            >
                              <T.Label color="#EF4444">ลองใหม่</T.Label>
                            </TouchableOpacity>
                          </View>
                        ) : viewerUrl ? (
                          <View className="h-[650px] w-full rounded-[32px] overflow-hidden border border-slate-100 shadow-inner bg-slate-50">
                            {isWeb ? (
                              <iframe
                                src={viewerUrl}
                                style={{ width: '100%', height: '100%', border: 'none' }}
                                title="Document Preview"
                              />
                            ) : (
                              <WebView
                                source={{ uri: viewerUrl }}
                                style={{ flex: 1 }}
                                startInLoadingState={true}
                                javaScriptEnabled={true}
                                domStorageEnabled={true}
                                allowsInlineMediaPlayback={true}
                                mixedContentMode="always"
                                onShouldStartLoadWithRequest={(request) => {
                                  if (request.url.startsWith('https://docs.google.com')) return true;
                                  if (request.url.startsWith('https://view.officeapps.live.com')) return true;
                                  return false;
                                }}
                              />
                            )}
                          </View>
                        ) : null}
                      </View>
                    ) : (
                      /* ─── แท็บ Word ─── */
                      <View>
                        {!docxUrl ? (
                          <View className="h-64 bg-slate-50 rounded-[32px] items-center justify-center border-2 border-dashed border-slate-200">
                            <AlertCircle size={40} color="#2563EB" className="mb-3 opacity-50" />
                            <T.Body color="#94A3B8">ไม่พบไฟล์ Word สำหรับบทความนี้</T.Body>
                          </View>
                        ) : isLoadingDocxViewer ? (
                          <View className="h-[650px] w-full rounded-[32px] items-center justify-center bg-slate-50 border border-slate-100">
                            <ActivityIndicator size="large" color="#2563EB" />
                            <T.Body color="#94A3B8" className="mt-3">
                              กำลังโหลดตัวอย่าง Word ({wordViewerEngine === 'office' ? 'Office Online' : 'Google Docs'})...
                            </T.Body>
                          </View>
                        ) : docxViewerError ? (
                          <View className="h-64 bg-rose-50 rounded-[32px] items-center justify-center border-2 border-dashed border-rose-200 p-6">
                            <AlertCircle size={40} color="#F87171" />
                            <T.Body color="#EF4444" className="mt-3 text-center">{docxViewerError}</T.Body>
                            <View className="flex-row gap-2 mt-4">
                              <TouchableOpacity
                                onPress={() => {
                                  const nextEngine = wordViewerEngine === 'office' ? 'google' : 'office';
                                  setWordViewerEngine(nextEngine);
                                  loadDocxViewerUrl(nextEngine);
                                }}
                                className="px-4 py-2 bg-slate-800 rounded-xl"
                              >
                                <T.Label color="white">สลับเป็น {wordViewerEngine === 'office' ? 'Google Docs' : 'Office Online'}</T.Label>
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => loadDocxViewerUrl(wordViewerEngine)}
                                className="px-4 py-2 bg-rose-100 rounded-xl"
                              >
                                <T.Label color="#EF4444">ลองใหม่</T.Label>
                              </TouchableOpacity>
                            </View>
                          </View>
                        ) : docxViewerUrl ? (
                          <View>
                            {/* Engine Switcher Bar */}
                            <View className="flex-row items-center justify-between mb-3 px-1">
                              <View className="flex-row items-center gap-2">
                                <TouchableOpacity
                                  onPress={() => {
                                    setWordViewerEngine('office');
                                    loadDocxViewerUrl('office');
                                  }}
                                  activeOpacity={0.7}
                                  className={`px-3 py-1.5 rounded-xl border ${wordViewerEngine === 'office' ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-200'}`}
                                >
                                  <T.Label className={`text-xs font-bold ${wordViewerEngine === 'office' ? 'text-blue-600' : 'text-slate-500'}`}>
                                    Office Online
                                  </T.Label>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  onPress={() => {
                                    setWordViewerEngine('google');
                                    loadDocxViewerUrl('google');
                                  }}
                                  activeOpacity={0.7}
                                  className={`px-3 py-1.5 rounded-xl border ${wordViewerEngine === 'google' ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-200'}`}
                                >
                                  <T.Label className={`text-xs font-bold ${wordViewerEngine === 'google' ? 'text-blue-600' : 'text-slate-500'}`}>
                                    Google Docs
                                  </T.Label>
                                </TouchableOpacity>
                              </View>

                              <TouchableOpacity
                                onPress={() => openDocxExternal(wordViewerEngine)}
                                activeOpacity={0.7}
                                className="flex-row items-center gap-1 py-1.5 px-3 rounded-xl bg-slate-100"
                              >
                                <ExternalLink size={12} color="#64748B" />
                                <T.Label className="text-[11px] text-slate-600">เปิดเต็มจอ</T.Label>
                              </TouchableOpacity>
                            </View>

                            {/* Word Document Inline Container */}
                            <View className="h-[650px] w-full rounded-[32px] overflow-hidden border border-slate-100 shadow-inner bg-slate-50">
                              {isWeb ? (
                                <iframe
                                  src={docxViewerUrl}
                                  style={{ width: '100%', height: '100%', border: 'none' }}
                                  title="Word Document Preview"
                                />
                              ) : (
                                <WebView
                                  source={{ uri: docxViewerUrl }}
                                  style={{ flex: 1 }}
                                  startInLoadingState={true}
                                  javaScriptEnabled={true}
                                  domStorageEnabled={true}
                                  allowsInlineMediaPlayback={true}
                                  mixedContentMode="always"
                                  onShouldStartLoadWithRequest={(request) => {
                                    if (request.url.startsWith('https://docs.google.com')) return true;
                                    if (request.url.startsWith('https://view.officeapps.live.com')) return true;
                                    if (request.url.startsWith('about:blank')) return true;
                                    return false;
                                  }}
                                />
                              )}
                            </View>
                          </View>
                        ) : null}
                      </View>
                    )}
                  </View>
                )}
              </View>
            </View>

            {/* ─── Card 2: ไฟล์เพิ่มเติม (Supplementary Files) ─── */}
            <View className="bg-white rounded-[36px] border border-slate-100 overflow-hidden shadow-xl shadow-slate-100 mt-6 p-5 sm:p-6">
              {/* Header */}
              <View className="flex-row items-start justify-between mb-5">
                <View className="flex-row items-start gap-3 flex-1 min-w-0 pr-2">
                  <View className="w-10 h-10 rounded-xl bg-purple-100 items-center justify-center shrink-0 mt-0.5">
                    <Layers size={20} color="#7C3AED" />
                  </View>
                  <View className="flex-1 min-w-0">
                    <View className="flex-row items-center gap-2 flex-wrap">
                      <T.Headline className="text-slate-800 text-[15px] font-bold">ไฟล์เพิ่มเติม (Supplementary)</T.Headline>
                      {supplementaryFiles.length > 0 && (
                        <View className="px-2.5 py-0.5 bg-purple-50 rounded-full border border-purple-200">
                          <T.Label className="text-purple-700 text-[11px] font-bold">{supplementaryFiles.length} ไฟล์</T.Label>
                        </View>
                      )}
                    </View>
                    <T.Body className="text-slate-400 text-xs mt-0.5" numberOfLines={2}>
                      ไฟล์รูปภาพ หรือไฟล์ zip ที่ผู้นิพนธ์แนบประกอบบทความ
                    </T.Body>
                  </View>
                </View>
              </View>

              {supplementaryFiles.length === 0 ? (
                <View className="py-8 bg-slate-50/70 rounded-3xl items-center justify-center border border-dashed border-slate-200">
                  <FolderArchive size={32} color="#94A3B8" className="mb-2 opacity-60" />
                  <T.Body color="#94A3B8" className="text-xs">ไม่มีไฟล์เพิ่มเติมสำหรับบทความนี้</T.Body>
                </View>
              ) : (
                <View className="space-y-3">
                  {supplementaryFiles.map((f, idx) => {
                    const isImage = f.type === 'image';
                    const isZip = f.type === 'zip';

                    return (
                      <View 
                        key={idx} 
                        className="bg-slate-50/90 border border-slate-200/70 rounded-2xl p-4 mb-3"
                      >
                        {/* Top Row: File icon + Name + Type Badge */}
                        <View className="flex-row items-start gap-3 mb-3">
                          <View className={`w-10 h-10 rounded-xl items-center justify-center shrink-0 mt-0.5 ${isImage ? 'bg-amber-100' : isZip ? 'bg-indigo-100' : 'bg-slate-200'}`}>
                            {isImage ? (
                              <ImageIcon size={20} color="#D97706" />
                            ) : isZip ? (
                              <FolderArchive size={20} color="#4F46E5" />
                            ) : (
                              <FileText size={20} color="#475569" />
                            )}
                          </View>
                          <View className="flex-1 min-w-0">
                            <T.Headline className="text-slate-800 text-sm font-bold leading-snug" numberOfLines={2}>
                              {f.name}
                            </T.Headline>
                            <View className="flex-row items-center gap-2 mt-1">
                              <View className={`px-2 py-0.5 rounded-md ${isImage ? 'bg-amber-50 border border-amber-200' : isZip ? 'bg-indigo-50 border border-indigo-200' : 'bg-slate-100 border border-slate-200'}`}>
                                <T.Label className={`text-[10px] font-bold ${isImage ? 'text-amber-700' : isZip ? 'text-indigo-700' : 'text-slate-600'}`}>
                                  {isImage ? 'รูปภาพ' : isZip ? 'ZIP / Archive' : 'ไฟล์แนบ'}
                                </T.Label>
                              </View>
                            </View>
                          </View>
                        </View>

                        {/* Bottom Row: Actions (Full-width / balanced for mobile) */}
                        <View className="flex-row items-center gap-2 pt-2.5 border-t border-slate-200/60">
                          {isImage && (
                            <TouchableOpacity
                              onPress={() => handleOpenSuppFile(f)}
                              activeOpacity={0.7}
                              className="flex-1 py-2.5 rounded-xl bg-amber-500 flex-row items-center justify-center gap-1.5 shadow-sm"
                            >
                              <Eye size={14} color="white" />
                              <T.Label className="text-white text-xs font-bold">ดูรูปภาพ</T.Label>
                            </TouchableOpacity>
                          )}
                          <TouchableOpacity
                            onPress={() => handleOpenSuppFile(f)}
                            activeOpacity={0.7}
                            className={`${isImage ? 'flex-1' : 'w-full'} py-2.5 rounded-xl bg-slate-800 flex-row items-center justify-center gap-1.5 shadow-sm`}
                          >
                            <Download size={14} color="white" />
                            <T.Label className="text-white text-xs font-bold">
                              {isZip ? 'ดาวน์โหลด .ZIP' : 'ดาวน์โหลด'}
                            </T.Label>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInRight.duration(400)} className="pt-8">
            <LinearGradient
              colors={['#EEFBE7', '#D6F5C9']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="rounded-[40px] p-10 mb-10 flex-row items-center justify-between border border-green-100 shadow-sm"
            >
              <View>
                <T.Label color="#2D6B1A" className="mb-3">TOTAL SCORE</T.Label>
                <View className="flex-row items-baseline gap-1">
                  <T.Display color="#2D6B1A" className="text-6xl">{totalScore}</T.Display>
                  <T.Display color="#A2CB8B" className="text-2xl">/100</T.Display>
                </View>
              </View>
              <View
                className={`px-5 py-5 rounded-[24px] border items-center justify-center shadow-sm min-w-[140px] ${totalScore === 0 ? 'bg-white border-slate-100' :
                    totalScore >= 80 ? 'bg-emerald-50 border-emerald-100' :
                      totalScore >= 50 ? 'bg-amber-50 border-amber-100' :
                        'bg-rose-50 border-rose-100'
                  }`}
              >
                <View className={`w-10 h-10 rounded-full items-center justify-center mb-2 border ${totalScore === 0 ? 'bg-slate-50 border-slate-100' :
                    totalScore >= 80 ? 'bg-emerald-100 border-emerald-200' :
                      totalScore >= 50 ? 'bg-amber-100 border-amber-200' :
                        'bg-rose-100 border-rose-200'
                  }`}>
                  {totalScore === 0 ? <AlertCircle size={22} color="#94A3B8" /> :
                    totalScore >= 80 ? <CheckCircle2 size={22} color="#059669" /> :
                      totalScore >= 50 ? <FileDiff size={22} color="#D97706" /> :
                        <X size={22} color="#E11D48" />}
                </View>
                <T.Label
                  className="text-center"
                  color={
                    totalScore === 0 ? '#94A3B8' :
                      totalScore >= 80 ? '#059669' :
                        totalScore >= 50 ? '#D97706' :
                          '#E11D48'
                  }
                >
                  {totalScore === 0 ? 'ยังไม่ได้ประเมิน' :
                    totalScore >= 80 ? 'แนะนำ : ผ่าน (Accept)' :
                      totalScore >= 50 ? 'แนะนำ : แก้ไข (Revision)' :
                        'แนะนำ : ไม่ผ่าน (Reject)'}
                </T.Label>
              </View>
            </LinearGradient>

            <View className="flex-row items-center gap-3 mb-8 ml-2">
              <View className="w-8 h-8 rounded-xl bg-green-100 items-center justify-center">
                <BookOpen size={16} color={Colors.accent} />
              </View>
              <T.Headline className="text-slate-800">เกณฑ์การคัดเลือก (Criteria)</T.Headline>
            </View>

            <View className="space-y-8">
              {criteriaList.map((c, idx) => {
                // 💡 แยก Component ออกมาเพื่อเลี่ยงบัค Animated บน Web
                const CriteriaCard = (
                  <View className="bg-slate-50/70 p-5 rounded-[24px] border border-slate-100 mb-5">
                    <View className="flex-row justify-between items-start mb-4">
                      <View className="flex-1 pr-3">
                        <T.Headline className="text-slate-800 text-[15px] font-bold leading-snug">{c.label}</T.Headline>
                        <T.Body color="#64748B" className="mt-1 text-[13px] leading-relaxed">{c.desc}</T.Body>
                      </View>
                      <View 
                        className="bg-white border border-slate-200 rounded-2xl items-center justify-center shadow-sm"
                        style={{ width: 72, height: 58, flexShrink: 0 }}
                      >
                        <TextInput
                          keyboardType="numeric"
                          placeholder="0"
                          placeholderTextColor="#94A3B8"
                          editable={!readOnly}
                          value={scores[c.id as keyof typeof scores]}
                          onChangeText={(v) => handleScoreChange(c.id, v, c.max)}
                          className="text-lg text-slate-800 p-0 text-center font-bold"
                          style={{ fontFamily: 'Sarabun_700Bold', opacity: readOnly ? 0.7 : 1, width: '100%' }}
                        />
                        <T.Label color="#94A3B8" className="text-[11px] font-medium mt-0.5">/ {c.max}</T.Label>
                      </View>
                    </View>

                    <View className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
                      <TextInput
                        multiline
                        placeholder="พิมพ์ข้อเสนอแนะรายหัวข้อ..."
                        placeholderTextColor="#94A3B8"
                        editable={!readOnly}
                        value={criteriaComments[c.id as keyof typeof criteriaComments]}
                        onChangeText={(text) => setCriteriaComments(prev => ({ ...prev, [c.id]: text }))}
                        className="text-[13px] text-slate-600 min-h-[50px] p-0"
                        style={{ fontFamily: 'Sarabun_400Regular', textAlignVertical: 'top', opacity: readOnly ? 0.7 : 1 }}
                      />
                    </View>
                  </View>
                );

                // ถ้ารันบนเว็บ ให้เรนเดอร์ View ธรรมดา
                if (isWeb) {
                  return <View key={c.id}>{CriteriaCard}</View>;
                }

                // ถ้าเป็นแอป ให้เรนเดอร์พร้อม Animated.View
                return (
                  <Animated.View key={c.id} entering={FadeInDown.delay(idx * 100).duration(500)}>
                    {CriteriaCard}
                  </Animated.View>
                );
              })}
            </View>

            <View className="h-px bg-slate-100 w-full my-10" />

            <View className="flex-row items-center gap-3 mb-8 ml-2">
              <View className="w-8 h-8 rounded-xl bg-green-100 items-center justify-center">
                <Scale size={16} color={Colors.accent} />
              </View>
              <T.Headline className="text-slate-800">จุดตัดสินใจ (Decision)</T.Headline>
            </View>

            <View className="space-y-4 mb-10">
              <DecisionCard
                label="Accept (ผ่าน)"
                desc="ไม่ต้องแก้ไขสาระสำคัญ"
                selected={decision === 'accept'}
                color="#10B981"
                onClick={() => !readOnly && setDecision('accept')}
                readOnly={readOnly}
              />
              <DecisionCard
                label="Revision (ตอบรับแบบมีเงื่อนไข)"
                desc="แก้ไขตามข้อเสนอแนะเพื่อขอดูซ้ำ"
                selected={decision === 'revision'}
                color="#F59E0B"
                onClick={() => !readOnly && setDecision('revision')}
                readOnly={readOnly}
              />
              <DecisionCard
                label="Reject (ไม่ผ่าน)"
                desc="เนื้อหาไม่ตรงตามเกณฑ์หรือไม่สมบูรณ์"
                selected={decision === 'reject'}
                color="#E11D48"
                onClick={() => !readOnly && setDecision('reject')}
                readOnly={readOnly}
              />
            </View>

            {/* 1. ข้อเสนอแนะภาพรวม (ส่งให้ผู้แต่ง) */}
            <View className="flex-row items-center gap-3 mb-3 ml-2">
              <View className="w-8 h-8 rounded-xl bg-emerald-100 items-center justify-center">
                <PenLine size={16} color="#059669" />
              </View>
              <T.Headline className="text-slate-800 text-[16px] font-bold">ข้อเสนอแนะภาพรวม (ส่งให้ผู้แต่ง)</T.Headline>
            </View>
            <TextInput
              multiline
              value={generalComment}
              editable={!readOnly}
              onChangeText={setGeneralComment}
              placeholder={readOnly ? "ไม่มีข้อเสนอแนะ" : "พิมพ์ข้อเสนอแนะเพื่อส่งให้ผู้แต่ง..."}
              placeholderTextColor="#94A3B8"
              className="bg-white border border-slate-200 rounded-[24px] p-6 text-sm min-h-[140px] shadow-sm text-slate-700 mb-8"
              style={{ fontFamily: 'Sarabun_400Regular', textAlignVertical: 'top', lineHeight: 22, opacity: readOnly ? 0.7 : 1 }}
            />

            {/* 2. ข้อเสนอ (ส่งให้ Admin) */}
            <View className="flex-row items-center gap-3 mb-3 ml-2">
              <View className="w-8 h-8 rounded-xl bg-emerald-100 items-center justify-center">
                <FileText size={16} color="#059669" />
              </View>
              <T.Headline className="text-slate-800 text-[16px] font-bold">ข้อเสนอ (ส่งให้ Admin)</T.Headline>
            </View>
            <TextInput
              multiline
              value={adminComment}
              editable={!readOnly}
              onChangeText={setAdminComment}
              placeholder={readOnly ? "ไม่มีข้อเสนอแนะสำหรับผู้ดูแลระบบ" : "พิมพ์ข้อเสนอแนะเพื่อส่งให้ผู้ดูแลระบบ..."}
              placeholderTextColor="#94A3B8"
              className="bg-white border border-slate-200 rounded-[24px] p-6 text-sm min-h-[140px] shadow-sm text-slate-700 mb-8"
              style={{ fontFamily: 'Sarabun_400Regular', textAlignVertical: 'top', lineHeight: 22, opacity: readOnly ? 0.7 : 1 }}
            />

            {/* 3. ไฟล์ข้อเสนอแนะ */}
            <View className="mb-8">
              <View className="flex-row items-center gap-3 mb-2 ml-2">
                <View className="w-8 h-8 rounded-xl bg-emerald-100 items-center justify-center">
                  <UploadCloud size={16} color="#059669" />
                </View>
                <T.Headline className="text-slate-800 text-[16px] font-bold">ไฟล์ข้อเสนอแนะ</T.Headline>
              </View>
              <T.Body className="text-xs text-slate-500 mb-4 ml-2" style={{ fontFamily: 'Sarabun_400Regular' }}>
                อัปโหลดไฟล์ข้อเสนอแนะเพิ่มเติม (PDF/Word ที่ตรวจแก้แล้ว) เพื่อส่งให้ผู้แต่งนำกลับไปแก้ไข
              </T.Body>

              {/* Upload Card / File Display */}
              {feedbackFileName ? (
                <View className="bg-emerald-50/70 border border-emerald-200 rounded-[24px] p-5 flex-row items-center justify-between">
                  <View className="flex-row items-center gap-3 flex-1 pr-3">
                    <View className="w-12 h-12 rounded-2xl bg-emerald-100 items-center justify-center">
                      <Paperclip size={20} color="#059669" />
                    </View>
                    <View className="flex-1">
                      <T.Headline className="text-slate-800 text-sm font-bold truncate" numberOfLines={1}>
                        {feedbackFileName}
                      </T.Headline>
                      <T.Body className="text-slate-500 text-xs mt-0.5">
                        {feedbackFileSize ? `${(feedbackFileSize / 1024 / 1024).toFixed(2)} MB` : 'ไฟล์พร้อมส่ง'}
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
                        <T.Body className="text-emerald-600 text-xs font-bold mt-0.5">กดเพื่อเปิดดูไฟล์เดิม</T.Body>
                      </TouchableOpacity>
                    </View>
                  </View>
                  {!readOnly && (
                    <TouchableOpacity
                      onPress={handlePickFeedbackFile}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 items-center justify-center"
                      activeOpacity={0.7}
                    >
                      <T.Label className="text-white text-xs font-bold">เปลี่ยนไฟล์</T.Label>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                <TouchableOpacity
                  onPress={handlePickFeedbackFile}
                  disabled={readOnly}
                  activeOpacity={0.7}
                  className="bg-emerald-50/30 border-2 border-dashed border-emerald-300 rounded-[28px] p-8 items-center justify-center"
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
          </Animated.View>
        )}
      </ScrollView>
      </View>

      {/* Footer Button */}
      {(!readOnly || activeTab === 'doc') && (
        <View className="absolute bottom-0 left-0 right-0 p-8 bg-white/90 border-t border-slate-50 backdrop-blur-md">
          <TouchableOpacity
            onPress={() => activeTab === 'doc' ? setActiveTab('form') : handleSubmit()}
            disabled={isSubmitting}
            activeOpacity={0.8}
            className="w-full py-5 rounded-[28px] flex-row items-center justify-center gap-3 shadow-lg shadow-green-100"
            style={{ backgroundColor: '#C7EABB' }}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#2D6B1A" size="small" />
            ) : (
              <>
                <Send size={20} color="#2D6B1A" />
                <T.Label color="#2D6B1A">
                  {activeTab === 'doc' ? 'ไปหน้าการประเมินคะแนน' : (isEdit ? 'ยืนยันการแก้ไข' : 'ส่งผลการประเมิน')}
                </T.Label>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const DecisionCard = ({ label, desc, selected, color, onClick, readOnly }: any) => (
  <TouchableOpacity
    onPress={onClick}
    activeOpacity={readOnly ? 1 : 0.8}
    className={`p-7 rounded-[32px] border-2 mb-4 flex-row items-center gap-5 ${selected
      ? `bg-white shadow-lg`
      : 'bg-white border-slate-50'
      }`}
    style={[
      selected ? { borderColor: color, backgroundColor: `${color}05` } : { borderColor: '#F8FAFC' },
      readOnly && !selected ? { opacity: 0.4 } : {}
    ]}
  >
    <View className={`w-7 h-7 rounded-full border-2 items-center justify-center`}
      style={{ borderColor: selected ? color : '#E2E8F0' }}
    >
      {selected && <View className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: color }} />}
    </View>
    <View className="flex-1">
      <T.Headline className="mb-1" color={selected ? color : '#94A3B8'}>
        {label}
      </T.Headline>
      <T.Body color="#94A3B8">
        {desc}
      </T.Body>
    </View>
  </TouchableOpacity>
);
