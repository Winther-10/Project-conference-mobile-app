import React, { useState, useEffect } from 'react';
import { 
  View, Text, TouchableOpacity, ScrollView, Platform, Alert, 
  ActivityIndicator, Linking, Modal, useWindowDimensions, Image 
} from 'react-native';
import { 
  ChevronLeft, FileText, AlertCircle, X, Download, BookOpen, 
  ExternalLink, Image as ImageIcon, FolderArchive, Eye, Maximize2, 
  Layers, Edit3, CheckCircle2
} from 'lucide-react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { evaluatorService } from '../services/evaluatorService';
import { T } from '../components/Typography';
import { Colors } from '../theme/tokens';
import { WebView } from 'react-native-webview';
import { AppHeader } from '../components/AppHeader';

export default function EvaluationPhase1Screen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { 
    paperId = 'CS-000', 
    assignmentId, 
    title = 'Untitled Article', 
    pdfUrl: initialPdfUrl, 
    docxUrl: initialDocxUrl, 
    readOnly = false, 
    authorName, 
    authorUni 
  } = (route.params || {}) as any;

  const [pdfUrl, setPdfUrl] = useState<string | null>(initialPdfUrl || null);
  const [docxUrl, setDocxUrl] = useState<string | null>(initialDocxUrl || null);

  // Fullscreen Viewer State (Option 1: On-Demand Fullscreen Modal)
  const [activeModalDoc, setActiveModalDoc] = useState<'pdf' | 'docx' | null>(null);
  const [modalViewerUrl, setModalViewerUrl] = useState<string | null>(null);
  const [isLoadingModalViewer, setIsLoadingModalViewer] = useState(false);
  const [modalViewerError, setModalViewerError] = useState<string | null>(null);

  // Supplementary Files from Author (.png, .jpg, .zip, etc.)
  const [supplementaryFiles, setSupplementaryFiles] = useState<Array<{ name: string; url: string; type: 'image' | 'zip' | 'other' }>>([]);
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<{ name: string; url: string } | null>(null);

  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingWord, setIsDownloadingWord] = useState(false);

  const [resolvedPdfUrl, setResolvedPdfUrl] = useState<string | null>(null);
  const [resolvedDocxUrl, setResolvedDocxUrl] = useState<string | null>(null);

  const { height: windowHeight } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';

  const resolvePdfUrl = async (): Promise<string> => {
    if (resolvedPdfUrl) return resolvedPdfUrl;
    if (!pdfUrl) throw new Error('ไม่พบ URL ของไฟล์ PDF');
    const url = pdfUrl.startsWith('http')
      ? pdfUrl
      : await evaluatorService.getPaperSignedUrl(pdfUrl);
    setResolvedPdfUrl(url);
    return url;
  };

  const resolveDocxUrl = async (): Promise<string> => {
    if (resolvedDocxUrl) return resolvedDocxUrl;
    if (!docxUrl) throw new Error('ไม่พบ URL ของไฟล์ Word');
    const url = docxUrl.startsWith('http')
      ? docxUrl
      : await evaluatorService.getPaperSignedUrl(docxUrl);
    setResolvedDocxUrl(url);
    return url;
  };

  useEffect(() => {
    if (assignmentId) {
      loadPaperData();
    }
  }, [assignmentId]);

  const loadPaperData = async () => {
    try {
      const data = await evaluatorService.fetchEvaluationDetail(assignmentId);
      if (data && data.papers) {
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
    } catch (e) {
      console.log('Error loading paper details:', e);
    }
  };

  // เปิดดูตัวอย่างเอกสารแบบ Fullscreen Modal (ทำงานเดี่ยวๆ อิสระ ไม่ค้าง 100%)
  const handleOpenDocModal = async (type: 'pdf' | 'docx') => {
    try {
      setActiveModalDoc(type);
      setIsLoadingModalViewer(true);
      setModalViewerError(null);

      if (type === 'pdf') {
        const url = await resolvePdfUrl();
        if (isWeb || Platform.OS === 'ios') {
          setModalViewerUrl(url);
        } else {
          setModalViewerUrl(`https://docs.google.com/viewer?embedded=true&url=${encodeURIComponent(url)}`);
        }
      } else {
        const url = await resolveDocxUrl();
        setModalViewerUrl(`https://docs.google.com/viewer?embedded=true&url=${encodeURIComponent(url)}`);
      }
    } catch (e: any) {
      console.error('Error opening document modal:', e);
      setModalViewerError(e?.message || 'ไม่สามารถเปิดเอกสารได้');
    } finally {
      setIsLoadingModalViewer(false);
    }
  };

  const handleCloseDocModal = () => {
    setActiveModalDoc(null);
    setModalViewerUrl(null);
    setModalViewerError(null);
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

  const handleDownloadPdf = async () => {
    if (!pdfUrl) {
      Alert.alert('ไม่พบไฟล์', 'ไม่มีไฟล์ PDF สำหรับบทความนี้');
      return;
    }
    try {
      setIsDownloadingPdf(true);
      const url = await resolvePdfUrl();
      Linking.openURL(url);
    } catch (error) {
      Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถเปิดไฟล์ได้');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadWord = async () => {
    if (!docxUrl) {
      Alert.alert('ไม่พบไฟล์', 'ไม่มีไฟล์ Word สำหรับบทความนี้');
      return;
    }
    try {
      setIsDownloadingWord(true);
      const url = await resolveDocxUrl();
      if (Platform.OS === 'web') {
        const link = document.createElement('a');
        link.href = url;
        link.download = `${paperId}.docx`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        Linking.openURL(url);
      }
    } catch (error) {
      Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถเปิดไฟล์ได้');
    } finally {
      setIsDownloadingWord(false);
    }
  };

  const navigateToEvaluationForm = () => {
    navigation.navigate('EvaluationFormPhase1', {
      paperId,
      assignmentId,
      title,
      pdfUrl,
      docxUrl,
      readOnly,
      authorName,
      authorUni,
    });
  };

  return (
    <SafeAreaView 
      style={isWeb ? { height: windowHeight, backgroundColor: '#F8FAFC' } : { flex: 1, backgroundColor: '#F8FAFC' }} 
      edges={['top']}
    >
      {/* 1. On-Demand Fullscreen Document Viewer Modal (Ultra Fast & Zero-Freeze) */}
      <Modal visible={!!activeModalDoc} animationType="slide" onRequestClose={handleCloseDocModal}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#0F172A' }} edges={['top', 'bottom']}>
          {/* Modal Top Bar */}
          <View className="flex-row items-center justify-between px-6 py-4 bg-slate-900 border-b border-slate-800">
            <View className="flex-row items-center gap-3 flex-1 pr-4">
              <View className={`w-9 h-9 rounded-xl items-center justify-center ${activeModalDoc === 'pdf' ? 'bg-rose-500/20' : 'bg-blue-500/20'}`}>
                {activeModalDoc === 'pdf' ? (
                  <FileText size={18} color="#F43F5E" />
                ) : (
                  <BookOpen size={18} color="#3B82F6" />
                )}
              </View>
              <View className="flex-1 min-w-0">
                <T.Headline className="text-white text-sm font-bold" numberOfLines={1}>
                  {paperId} ({activeModalDoc === 'pdf' ? 'PDF Viewer' : 'Word Viewer'})
                </T.Headline>
                <T.Body className="text-slate-400 text-xs truncate" numberOfLines={1}>{title}</T.Body>
              </View>
            </View>

            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={activeModalDoc === 'pdf' ? handleDownloadPdf : handleDownloadWord}
                className="px-3 py-1.5 bg-slate-800 rounded-xl flex-row items-center gap-1.5 border border-slate-700"
              >
                <Download size={13} color="#CBD5E1" />
                <T.Label className="text-slate-200 text-xs font-semibold">ดาวน์โหลด</T.Label>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleCloseDocModal}
                className="w-9 h-9 rounded-full bg-slate-800 items-center justify-center border border-slate-700"
              >
                <X size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Modal Content */}
          <View className="flex-1 bg-slate-950">
            {isLoadingModalViewer ? (
              <View className="flex-1 items-center justify-center">
                <ActivityIndicator size="large" color={activeModalDoc === 'pdf' ? '#E11D48' : '#2563EB'} />
                <T.Body color="#94A3B8" className="mt-3">
                  กำลังโหลดตัวอย่างเอกสาร {activeModalDoc === 'pdf' ? 'PDF' : 'Word'}...
                </T.Body>
              </View>
            ) : modalViewerError ? (
              <View className="flex-1 items-center justify-center p-8">
                <AlertCircle size={44} color="#F87171" className="mb-3" />
                <T.Headline className="text-white text-base font-bold text-center mb-2">ไม่สามารถเปิดตัวอย่างเอกสารได้</T.Headline>
                <T.Body color="#EF4444" className="text-center text-xs mb-6">{modalViewerError}</T.Body>
                <TouchableOpacity
                  onPress={() => activeModalDoc && handleOpenDocModal(activeModalDoc)}
                  className="px-6 py-3 bg-slate-800 rounded-2xl border border-slate-700"
                >
                  <T.Label color="white">ลองใหม่อีกครั้ง</T.Label>
                </TouchableOpacity>
              </View>
            ) : modalViewerUrl ? (
              isWeb ? (
                <iframe src={modalViewerUrl} style={{ width: '100%', height: '100%', border: 'none' }} title="Document Fullscreen" />
              ) : (
                <WebView
                  source={{ uri: modalViewerUrl }}
                  style={{ flex: 1 }}
                  startInLoadingState={true}
                  javaScriptEnabled={true}
                  domStorageEnabled={true}
                  scalesPageToFit={true}
                />
              )
            ) : null}
          </View>
        </SafeAreaView>
      </Modal>

      {/* 2. Image Lightbox Modal */}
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
        rightAction={{
          icon: Edit3,
          onPress: navigateToEvaluationForm,
          accessibilityLabel: 'Go to evaluation form'
        }}
      />

      <ScrollView 
        className="flex-1" 
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16, paddingBottom: 120 }} 
        showsVerticalScrollIndicator={isWeb}
        style={{ flex: 1, backgroundColor: '#F8FAFC' }}
      >
        {/* Article Overview Header Card */}
        <View className="bg-white rounded-3xl p-6 mb-6 border border-slate-100 shadow-sm">
          <View className="flex-row items-center gap-2 mb-2">
            <View className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200">
              <T.Label className="text-emerald-700 text-[11px] font-bold">{paperId}</T.Label>
            </View>
            <T.Label className="text-slate-400 text-xs font-semibold">เอกสารสำหรับตรวจประเมิน</T.Label>
          </View>
          <T.Display className="text-slate-800 leading-snug text-lg sm:text-xl font-bold">{title}</T.Display>
        </View>

        {/* Section: Document Files List (PDF and Word side-by-side / cards with preview & download) */}
        <View className="space-y-4 mb-6">
          {/* Card 1: PDF Document Card */}
          {pdfUrl && (
            <View className="bg-white rounded-3xl p-6 border border-rose-100 shadow-sm">
              <View className="flex-row items-start gap-4 mb-5">
                <View className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 items-center justify-center shrink-0 mt-0.5">
                  <FileText size={24} color="#E11D48" />
                </View>
                <View className="flex-1 min-w-0">
                  <View className="flex-row items-center gap-2 mb-1">
                    <T.Headline className="text-slate-800 text-base font-bold">เอกสาร PDF</T.Headline>
                    <View className="px-2 py-0.5 bg-rose-50 rounded-md border border-rose-200">
                      <T.Label className="text-rose-700 text-[10px] font-bold">PDF Format</T.Label>
                    </View>
                  </View>
                  <T.Body className="text-slate-500 text-xs leading-relaxed" numberOfLines={2}>
                    ไฟล์เอกสาร PDF พร้อมสำหรับเปิดอ่านตัวอย่างแบบเต็มจอ หรือดาวน์โหลด
                  </T.Body>
                </View>
              </View>

              {/* Action Buttons for PDF */}
              <View className="flex-row gap-3 pt-3 border-t border-slate-100">
                <TouchableOpacity
                  onPress={() => handleOpenDocModal('pdf')}
                  activeOpacity={0.8}
                  className="flex-1 py-3 px-4 rounded-2xl flex-row items-center justify-center gap-2 shadow-sm"
                  style={{ backgroundColor: '#E11D48' }}
                >
                  <Eye size={16} color="white" />
                  <T.Label color="white" className="font-bold text-xs">ดูตัวอย่าง PDF</T.Label>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleDownloadPdf}
                  disabled={isDownloadingPdf}
                  activeOpacity={0.7}
                  className="py-3 px-4 rounded-2xl bg-rose-50 border border-rose-200 flex-row items-center justify-center gap-1.5"
                >
                  {isDownloadingPdf ? (
                    <ActivityIndicator size="small" color="#E11D48" />
                  ) : (
                    <>
                      <Download size={15} color="#E11D48" />
                      <T.Label className="text-rose-700 text-xs font-bold">ดาวน์โหลด</T.Label>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Card 2: Word Document Card */}
          {docxUrl && (
            <View className="bg-white rounded-3xl p-6 border border-blue-100 shadow-sm mt-4">
              <View className="flex-row items-start gap-4 mb-5">
                <View className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 items-center justify-center shrink-0 mt-0.5">
                  <BookOpen size={24} color="#2563EB" />
                </View>
                <View className="flex-1 min-w-0">
                  <View className="flex-row items-center gap-2 mb-1">
                    <T.Headline className="text-slate-800 text-base font-bold">เอกสาร Word</T.Headline>
                    <View className="px-2 py-0.5 bg-blue-50 rounded-md border border-blue-200">
                      <T.Label className="text-blue-700 text-[10px] font-bold">DOCX Format</T.Label>
                    </View>
                  </View>
                  <T.Body className="text-slate-500 text-xs leading-relaxed" numberOfLines={2}>
                    ไฟล์เอกสาร Microsoft Word ต้นฉบับ พร้อมเปิดอ่านตัวอย่าง หรือดาวน์โหลด
                  </T.Body>
                </View>
              </View>

              {/* Action Buttons for Word */}
              <View className="flex-row gap-3 pt-3 border-t border-slate-100">
                <TouchableOpacity
                  onPress={() => handleOpenDocModal('docx')}
                  activeOpacity={0.8}
                  className="flex-1 py-3 px-4 rounded-2xl flex-row items-center justify-center gap-2 shadow-sm"
                  style={{ backgroundColor: '#2563EB' }}
                >
                  <Eye size={16} color="white" />
                  <T.Label color="white" className="font-bold text-xs">ดูตัวอย่าง Word</T.Label>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleDownloadWord}
                  disabled={isDownloadingWord}
                  activeOpacity={0.7}
                  className="py-3 px-4 rounded-2xl bg-blue-50 border border-blue-200 flex-row items-center justify-center gap-1.5"
                >
                  {isDownloadingWord ? (
                    <ActivityIndicator size="small" color="#2563EB" />
                  ) : (
                    <>
                      <Download size={15} color="#2563EB" />
                      <T.Label className="text-blue-700 text-xs font-bold">ดาวน์โหลด</T.Label>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}

          {!pdfUrl && !docxUrl && (
            <View className="h-56 bg-slate-50 rounded-3xl items-center justify-center border-2 border-dashed border-slate-200 p-6">
              <AlertCircle size={36} color="#A2CB8B" className="mb-2 opacity-50" />
              <T.Body color="#94A3B8">ไม่พบไฟล์เอกสารสำหรับบทความนี้</T.Body>
            </View>
          )}
        </View>

        {/* Supplementary Files Card */}
        <View className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm p-5 sm:p-6">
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
            <View className="py-7 bg-slate-50/70 rounded-2xl items-center justify-center border border-dashed border-slate-200">
              <FolderArchive size={28} color="#94A3B8" className="mb-2 opacity-60" />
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
      </ScrollView>

      {/* Bottom Sticky Action Bar: Go to Evaluation Form */}
      <View 
        className="bg-white border-t border-slate-100 shadow-lg"
        style={{
          paddingHorizontal: 20,
          paddingTop: 14,
          paddingBottom: Math.max(insets.bottom, 16) + (Platform.OS === 'android' ? 12 : 6),
        }}
      >
        <TouchableOpacity
          onPress={navigateToEvaluationForm}
          activeOpacity={0.8}
          className="w-full py-4 rounded-[22px] flex-row items-center justify-center gap-3 shadow-md shadow-green-100"
          style={{ backgroundColor: '#5A9E3A' }}
        >
          <Edit3 size={18} color="#FFFFFF" />
          <T.Label color="white" className="font-bold text-[15px]" style={{ fontFamily: 'Sarabun_700Bold', color: '#FFFFFF' }}>
            {readOnly ? 'ดูผลการประเมินที่บันทึกไว้' : 'ไปหน้าการประเมินคะแนน'}
          </T.Label>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
