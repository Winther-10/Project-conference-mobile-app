import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, TouchableOpacity, ScrollView, ActivityIndicator, Linking, Platform, Modal, TextInput, RefreshControl } from 'react-native';
import { Menu, Filter, CheckCircle2, Award, X, FileText, ChevronRight, Inbox, Clock, Layers, Trophy, RefreshCw, Search, ArrowDownUp, RotateCcw, Calendar, Check } from 'lucide-react-native';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../components/AppHeader';
import { T } from '../components/Typography';
import { Colors, Radius, Space } from '../theme/tokens';
import { evaluatorService } from '../services/evaluatorService';
import { useAuth } from '../contexts/AuthContext';

export default function HistoryScreen() {
  const navigation = useNavigation<any>();
  const { session } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activePhase, setActivePhase] = useState<1 | 2>(1);
  const [isEligibleP2, setIsEligibleP2] = useState(false);
  const [phase1History, setPhase1History] = useState<any[]>([]);
  const [phase2History, setPhase2History] = useState<any[]>([]);

  // Filter & Search states
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDecision, setFilterDecision] = useState<'all' | 'accept' | 'revision' | 'reject'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'score_high' | 'score_low'>('newest');

  const hasActiveFilters = searchQuery.trim().length > 0 || filterDecision !== 'all' || sortBy !== 'newest';

  const loadHistory = async (showLoading = true) => {
    if (!session?.user?.id) return;
    try {
      if (showLoading) setLoading(true);
      
      // Check eligibility and fetch history in parallel
      const [eligible, data] = await Promise.all([
        evaluatorService.checkPhase2Eligibility(session.user.id),
        evaluatorService.fetchEvaluationHistory(session.user.id)
      ]);

      setIsEligibleP2(eligible);

      // Phase 1: Filter assignments where status is completed or has score
      const p1 = (data || []).filter((item: any) => {
        const isCompleted = item.status?.toLowerCase() === 'completed';
        const hasScore = item.total_score !== null && item.total_score !== undefined;
        return isCompleted || hasScore;
      });
      
      // Phase 2: ONLY show entries that have BOTH phase2_completed_at AND phase2_total_score
      const p2 = (data || []).filter((item: any) => {
        const hasCompletedAt = item.phase2_completed_at != null;
        const hasPhase2Score = item.phase2_total_score != null;
        return hasCompletedAt && hasPhase2Score;
      });
      
      setPhase1History(p1);
      setPhase2History(p2);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Only load on mount and when session changes (NOT on activePhase tab change)
  useEffect(() => {
    loadHistory(true);
  }, [session?.user?.id]);

  useEffect(() => {
    const unsubscribeFocus = navigation.addListener('focus', () => {
      loadHistory(false);
    });
    return () => {
      unsubscribeFocus();
    };
  }, [navigation, session?.user?.id]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadHistory(false);
  }, [session?.user?.id]);

  // Fast In-Memory Computed & Filtered list (Zero lag on phase tab switch)
  const filteredData = useMemo(() => {
    let list = activePhase === 1 ? phase1History : phase2History;

    // 1. Search Query Filter
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter((item: any) => {
        const code = (item.papers?.paper_code || '').toLowerCase();
        const title = (item.papers?.title_th || '').toLowerCase();
        const author = item.papers?.users
          ? `${item.papers.users.first_name_th || ''} ${item.papers.users.last_name_th || ''}`.toLowerCase()
          : '';
        return code.includes(q) || title.includes(q) || author.includes(q);
      });
    }

    // 2. Decision Filter
    if (filterDecision !== 'all') {
      list = list.filter((item: any) => {
        const d = (item.decision || (activePhase === 2 ? (item.phase2_total_score > 0 ? 'accept' : 'reject') : (item.total_score > 0 ? 'accept' : 'reject'))).toLowerCase();
        if (filterDecision === 'revision') return d === 'revision' || d === 'revision_required' || d === 'minor_revision' || d === 'major_revision';
        return d === filterDecision;
      });
    }

    // 3. Sorting
    list = [...list].sort((a: any, b: any) => {
      const scoreA = activePhase === 2 ? (a.phase2_total_score || 0) : (a.total_score || 0);
      const scoreB = activePhase === 2 ? (b.phase2_total_score || 0) : (b.total_score || 0);
      const dateA = new Date(a.phase2_completed_at || a.completed_at || a.updated_at || a.created_at || 0).getTime();
      const dateB = new Date(b.phase2_completed_at || b.completed_at || b.updated_at || b.created_at || 0).getTime();

      if (sortBy === 'newest') return dateB - dateA;
      if (sortBy === 'oldest') return dateA - dateB;
      if (sortBy === 'score_high') return scoreB - scoreA;
      if (sortBy === 'score_low') return scoreA - scoreB;
      return 0;
    });

    return list;
  }, [activePhase, phase1History, phase2History, searchQuery, filterDecision, sortBy]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setFilterDecision('all');
    setSortBy('newest');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }} edges={['top']}>
      {/* Filter Modal */}
      <Modal visible={showFilterModal} transparent animationType="fade" onRequestClose={() => setShowFilterModal(false)}>
        <View className="flex-1 bg-black/60 items-center justify-center px-6" style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 }}>
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 32,
              padding: 26,
              width: '100%',
              maxWidth: 440,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 16 },
              shadowOpacity: 0.15,
              shadowRadius: 24,
              elevation: 20,
            }}
          >
            {/* Modal Header */}
            <View className="flex-row items-center justify-between mb-5">
              <View className="flex-row items-center gap-2.5">
                <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: '#ECFDF5', alignItems: 'center', justifyContent: 'center' }}>
                  <Filter size={18} color="#059669" />
                </View>
                <T.Headline style={{ fontSize: 17, fontWeight: '700', color: '#1E293B' }}>ตัวกรองประวัติการประเมิน</T.Headline>
              </View>
              <TouchableOpacity onPress={() => setShowFilterModal(false)} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}>
                <X size={16} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* 1. Search Box */}
            <View className="mb-4">
              <T.Label className="text-slate-500 text-xs font-bold mb-1.5">ค้นหาบทความ / ผู้นิพนธ์</T.Label>
              <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 gap-2">
                <Search size={16} color="#94A3B8" />
                <TextInput
                  placeholder="พิมพ์รหัสบทความ, ชื่อบทความ หรือชื่อผู้แต่ง..."
                  placeholderTextColor="#94A3B8"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  className="flex-1 text-sm text-slate-800 p-0"
                  style={{ fontFamily: 'Sarabun_400Regular' }}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <X size={14} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* 2. Decision Filter */}
            <View className="mb-4">
              <T.Label className="text-slate-500 text-xs font-bold mb-1.5">ผลการตัดสินใจ</T.Label>
              <View className="flex-row flex-wrap gap-2">
                {[
                  { key: 'all', label: 'ทั้งหมด' },
                  { key: 'accept', label: 'ตอบรับ (Accept)' },
                  { key: 'revision', label: 'แก้ไข (Revision)' },
                  { key: 'reject', label: 'ปฏิเสธ (Reject)' },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setFilterDecision(opt.key as any)}
                    className={`px-3 py-2 rounded-xl border ${filterDecision === opt.key ? 'bg-emerald-50 border-emerald-500' : 'bg-slate-50 border-slate-200'}`}
                  >
                    <T.Label className={`text-xs font-bold ${filterDecision === opt.key ? 'text-emerald-700' : 'text-slate-600'}`}>
                      {opt.label}
                    </T.Label>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* 3. Sorting */}
            <View className="mb-6">
              <T.Label className="text-slate-500 text-xs font-bold mb-1.5">เรียงลำดับตาม</T.Label>
              <View className="flex-row flex-wrap gap-2">
                {[
                  { key: 'newest', label: 'วันที่ล่าสุด' },
                  { key: 'oldest', label: 'วันที่เก่าสุด' },
                  { key: 'score_high', label: 'คะแนนมากไปน้อย' },
                  { key: 'score_low', label: 'คะแนนน้อยไปมาก' },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setSortBy(opt.key as any)}
                    className={`px-3 py-2 rounded-xl border ${sortBy === opt.key ? 'bg-emerald-50 border-emerald-500' : 'bg-slate-50 border-slate-200'}`}
                  >
                    <T.Label className={`text-xs font-bold ${sortBy === opt.key ? 'text-emerald-700' : 'text-slate-600'}`}>
                      {opt.label}
                    </T.Label>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Actions */}
            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={handleResetFilters}
                className="flex-1 py-3.5 rounded-2xl bg-slate-100 items-center justify-center"
              >
                <T.Title style={{ color: '#64748B', fontSize: 14, fontWeight: '700' }}>ล้างตัวกรอง</T.Title>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowFilterModal(false)}
                className="flex-1 py-3.5 rounded-2xl bg-emerald-600 items-center justify-center shadow-md shadow-emerald-200"
              >
                <T.Title style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>นำไปใช้</T.Title>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <AppHeader
        title="ประวัติการประเมิน"
        subtitle="EVALUATION HISTORY"
        leftAction={{
          icon: Menu,
          onPress: () => navigation.dispatch(DrawerActions.openDrawer()),
          accessibilityLabel: 'Open menu',
        }}
        rightAction={{
          icon: Filter,
          onPress: () => setShowFilterModal(true),
          accessibilityLabel: 'Filter',
        }}
      />

      {/* Modern, Zero-Lag Phase Switcher */}
      <View className="px-6 pt-4 pb-2">
        <View className="flex-row bg-slate-100 p-1.5 rounded-2xl border border-slate-200/70">
          <TouchableOpacity 
            onPress={() => setActivePhase(1)}
            activeOpacity={0.7}
            className={`flex-1 py-3 rounded-xl items-center flex-row justify-center gap-2 ${
              activePhase === 1 ? 'bg-white shadow-xs' : ''
            }`}
          >
            <FileText size={16} color={activePhase === 1 ? Colors.accent : '#94A3B8'} />
            <T.Label className={`font-bold text-xs ${activePhase === 1 ? 'text-emerald-700' : 'text-slate-500'}`}>
              Phase 1 (เบื้องต้น)
            </T.Label>
            <View className={`px-2 py-0.5 rounded-full ${activePhase === 1 ? 'bg-emerald-50' : 'bg-slate-200/80'}`}>
              <T.Label className={`text-[10px] font-bold ${activePhase === 1 ? 'text-emerald-700' : 'text-slate-600'}`}>
                {phase1History.length}
              </T.Label>
            </View>
          </TouchableOpacity>

          {isEligibleP2 && (
            <TouchableOpacity 
              onPress={() => setActivePhase(2)}
              activeOpacity={0.7}
              className={`flex-1 py-3 rounded-xl items-center flex-row justify-center gap-2 ${
                activePhase === 2 ? 'bg-white shadow-xs' : ''
              }`}
            >
              <Award size={16} color={activePhase === 2 ? '#2563EB' : '#94A3B8'} />
              <T.Label className={`font-bold text-xs ${activePhase === 2 ? 'text-blue-700' : 'text-slate-500'}`}>
                Phase 2 (นำเสนอ)
              </T.Label>
              <View className={`px-2 py-0.5 rounded-full ${activePhase === 2 ? 'bg-blue-50' : 'bg-slate-200/80'}`}>
                <T.Label className={`text-[10px] font-bold ${activePhase === 2 ? 'text-blue-700' : 'text-slate-600'}`}>
                  {phase2History.length}
                </T.Label>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* Active Filter Indicator */}
        {hasActiveFilters && (
          <View className="flex-row items-center justify-between mt-3 bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-100">
            <T.ThaiBody className="text-xs text-emerald-800 font-medium">
              พบ {filteredData.length} รายการ (กำลังกรองข้อมูล)
            </T.ThaiBody>
            <TouchableOpacity onPress={handleResetFilters} className="flex-row items-center gap-1">
              <RotateCcw size={12} color="#059669" />
              <T.Label className="text-[11px] text-emerald-700 font-bold">ล้างค่า</T.Label>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={Colors.accent} />
          <T.Body className="text-slate-400 mt-3 text-xs">กำลังโหลดประวัติการประเมิน...</T.Body>
        </View>
      ) : (
        <ScrollView 
          className="flex-1" 
          contentContainerStyle={{ padding: 24, paddingBottom: 140 }} 
          showsVerticalScrollIndicator={false}
          style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.accent]} />
          }
        >
          {filteredData.length === 0 ? (
            <View className="items-center justify-center py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 p-8 mt-4">
              <Inbox size={44} color="#94A3B8" className="mb-3 opacity-60" />
              <T.Headline className="text-slate-700 font-bold text-sm text-center mb-1">
                {hasActiveFilters ? 'ไม่พบข้อมูลที่ตรงกับตัวกรอง' : `ยังไม่พบประวัติการประเมินใน Phase ${activePhase}`}
              </T.Headline>
              <T.Body className="text-slate-400 text-xs text-center">
                {hasActiveFilters ? 'ลองเปลี่ยนคำค้นหาหรือตัวกรอง' : 'รายการบทความที่คุณประเมินเสร็จสิ้นจะแสดงที่นี่'}
              </T.Body>
            </View>
          ) : (
            <View className="space-y-4">
              {filteredData.map((item, index) => {
                const isP2 = activePhase === 2;
                const displayScore = isP2 ? (item.phase2_total_score || 0) : (item.total_score || 0);
                const rawDecision = item.decision || (displayScore > 0 ? 'accept' : 'reject');
                const decision = rawDecision.toLowerCase();
                
                const rawDate = isP2 
                  ? (item.phase2_completed_at || item.updated_at || item.created_at || item.inserted_at) 
                  : (item.completed_at || item.updated_at || item.created_at || item.inserted_at);
                
                const finalDate = rawDate || item.papers?.created_at;

                const formattedDate = finalDate ? new Date(finalDate).toLocaleDateString('th-TH', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                }) : '—';

                const formattedTime = finalDate ? new Date(finalDate).toLocaleTimeString('th-TH', {
                  hour: '2-digit',
                  minute: '2-digit'
                }) : '';

                const isReject = decision === 'reject';
                const isRevision = decision === 'revision' || decision === 'revision_required' || decision === 'minor_revision' || decision === 'major_revision';

                return (
                  <View 
                    key={item.assignment_id || index}
                    className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs mb-4"
                  >
                    {/* Top Row: Code & Score / Decision Status */}
                    <View className="flex-row justify-between items-center mb-3 flex-wrap gap-2">
                      <View className="flex-row items-center gap-2">
                        <View className="px-2.5 py-0.5 bg-slate-100 rounded-full border border-slate-200">
                          <T.Label className="text-slate-700 font-bold text-xs">
                            {item.papers?.paper_code || 'CS-000'}
                          </T.Label>
                        </View>
                        <View className="px-2 py-0.5 bg-emerald-50 rounded-full border border-emerald-200">
                          <T.Label className="text-emerald-700 font-bold text-xs">
                            คะแนน : {displayScore}/100
                          </T.Label>
                        </View>
                      </View>

                      {/* Decision Badge */}
                      <View className={`px-3 py-1 rounded-xl flex-row items-center gap-1.5 ${
                        isReject ? 'bg-rose-50 border border-rose-200' : isRevision ? 'bg-amber-50 border border-amber-200' : 'bg-emerald-50 border border-emerald-200'
                      }`}>
                        {isReject ? (
                          <X size={12} color="#E11D48" />
                        ) : isRevision ? (
                          <RefreshCw size={12} color="#D97706" />
                        ) : (
                          <CheckCircle2 size={12} color="#059669" />
                        )}
                        <T.Label className={`font-bold text-[11px] ${
                          isReject ? 'text-rose-700' : isRevision ? 'text-amber-700' : 'text-emerald-700'
                        }`}>
                          {isReject ? 'Reject' : isRevision ? 'Revision' : 'Accept'}
                        </T.Label>
                      </View>
                    </View>

                    {/* Paper Title */}
                    <T.Headline className="text-slate-800 text-base font-bold mb-2 leading-snug" numberOfLines={2}>
                      {item.papers?.title_th || 'Untitled Paper'}
                    </T.Headline>

                    {/* Evaluated Timestamp */}
                    <View className="flex-row items-center gap-1.5 mb-5">
                      <Clock size={13} color="#94A3B8" />
                      <T.Body className="text-slate-400 text-xs">
                        ตรวจเมื่อ {formattedDate} {formattedTime ? `เวลา ${formattedTime} น.` : ''}
                      </T.Body>
                    </View>

                    {/* Action Button */}
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => {
                        const routeName = activePhase === 1 ? 'ReviewPhase1' : 'ReviewPhase2';
                        navigation.navigate(routeName, {
                          assignmentId: item.assignment_id,
                          paperId: item.papers?.paper_code,
                          title: item.papers?.title_th,
                          pdfUrl: item.papers?.pdf_url || item.papers?.file_url,
                          docxUrl: item.papers?.docx_url,
                          readOnly: true,
                          authorName: item.papers?.users ? `${item.papers.users.first_name_th || ''} ${item.papers.users.last_name_th || ''}`.trim() : undefined,
                          authorUni: item.papers?.users?.institution || undefined,
                        });
                      }}
                      className="w-full py-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-2xl flex-row items-center justify-center gap-2"
                    >
                      <T.Label className="text-slate-700 font-bold text-xs">ดูรายละเอียดและผลการประเมิน</T.Label>
                      <ChevronRight size={14} color="#64748B" />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
