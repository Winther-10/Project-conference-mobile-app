import React, { useEffect, useState, useMemo } from 'react';
import { View, TouchableOpacity, ScrollView, ActivityIndicator, Linking, Platform, Modal, TextInput } from 'react-native';
import { Menu, Filter, CheckCircle2, Award, X, FileText, ChevronRight, Inbox, Clock, Layers, Trophy, RefreshCw, Search, ArrowDownUp, RotateCcw } from 'lucide-react-native';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../components/AppHeader';
import { T } from '../components/Typography';
import { Colors, Radius, Space } from '../theme/tokens';
import Animated, { FadeInDown, FadeInUp, FadeInRight } from 'react-native-reanimated';
import { evaluatorService } from '../services/evaluatorService';
import { useAuth } from '../contexts/AuthContext';

export default function HistoryScreen() {
  const navigation = useNavigation<any>();
  const { session } = useAuth();
  const [loading, setLoading] = useState(true);
  const [activePhase, setActivePhase] = useState(1);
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
      
      // Check eligibility first
      const eligible = await evaluatorService.checkPhase2Eligibility(session.user.id);
      setIsEligibleP2(eligible);

      // Fetch all assignments for this user
      const data = await evaluatorService.fetchEvaluationHistory(session.user.id);

      // Phase 1: Filter assignments where status is completed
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
    }
  };

  useEffect(() => {
    loadHistory(true);
  }, [session, activePhase]); // Reload when phase changes to ensure fresh look

  useEffect(() => {
    const unsubscribeFocus = navigation.addListener('focus', () => {
      loadHistory(false);
    });
    return () => {
      unsubscribeFocus();
    };
  }, [navigation, session, activePhase]);

  // Computed & Filtered list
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
        if (filterDecision === 'revision') return d === 'revision' || d === 'revision_required';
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
          <Animated.View
            entering={FadeInUp.duration(300)}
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
            {/* Header */}
            <View className="flex-row items-center justify-between mb-5">
              <View className="flex-row items-center gap-2.5">
                <View className="w-9 h-9 rounded-xl bg-emerald-50 items-center justify-center">
                  <Filter size={18} color="#059669" />
                </View>
                <T.Title className="text-lg font-bold text-slate-800">ตัวกรองประวัติการประเมิน</T.Title>
              </View>
              <TouchableOpacity onPress={() => setShowFilterModal(false)} className="p-1">
                <X size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {/* Search Input */}
            <View className="mb-5">
              <T.Label className="text-slate-400 font-bold mb-2 ml-1 text-[11px] uppercase tracking-wider">ค้นหาบทความ</T.Label>
              <View className="flex-row items-center bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3">
                <Search size={16} color="#94A3B8" style={{ marginRight: 10 }} />
                <TextInput
                  placeholder="รหัส หรือชื่อบทความ / ผู้นิพนธ์"
                  placeholderTextColor="#CBD5E1"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  className="flex-1 text-slate-800 font-medium text-sm"
                  style={{ fontFamily: 'Sarabun_400Regular' }}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <X size={16} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Decision Filter */}
            <View className="mb-5">
              <T.Label className="text-slate-400 font-bold mb-2 ml-1 text-[11px] uppercase tracking-wider">ผลการตัดสิน</T.Label>
              <View className="flex-row flex-wrap gap-2">
                {[
                  { key: 'all', label: 'ทั้งหมด' },
                  { key: 'accept', label: 'ผ่าน (Accept)' },
                  { key: 'revision', label: 'ให้แก้ไข (Revision)' },
                  { key: 'reject', label: 'ไม่ผ่าน (Reject)' },
                ].map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    onPress={() => setFilterDecision(item.key as any)}
                    className="px-3.5 py-2 rounded-xl border"
                    style={{
                      backgroundColor: filterDecision === item.key ? '#059669' : '#F8FAFC',
                      borderColor: filterDecision === item.key ? '#059669' : '#E2E8F0',
                    }}
                  >
                    <T.Label
                      style={{
                        color: filterDecision === item.key ? '#FFFFFF' : '#64748B',
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {item.label}
                    </T.Label>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Sort Order */}
            <View className="mb-6">
              <T.Label className="text-slate-400 font-bold mb-2 ml-1 text-[11px] uppercase tracking-wider">การเรียงลำดับ</T.Label>
              <View className="grid grid-cols-2 gap-2 flex-row flex-wrap">
                {[
                  { key: 'newest', label: 'ล่าสุดก่อน' },
                  { key: 'oldest', label: 'เก่าสุดก่อน' },
                  { key: 'score_high', label: 'คะแนน: สูง → ต่ำ' },
                  { key: 'score_low', label: 'คะแนน: ต่ำ → สูง' },
                ].map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    onPress={() => setSortBy(item.key as any)}
                    className="px-3.5 py-2 rounded-xl border"
                    style={{
                      backgroundColor: sortBy === item.key ? '#1E293B' : '#F8FAFC',
                      borderColor: sortBy === item.key ? '#1E293B' : '#E2E8F0',
                    }}
                  >
                    <T.Label
                      style={{
                        color: sortBy === item.key ? '#FFFFFF' : '#64748B',
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {item.label}
                    </T.Label>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Action Buttons */}
            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={handleResetFilters}
                className="flex-1 py-3.5 rounded-2xl bg-slate-100 border border-slate-200 flex-row items-center justify-center gap-1.5"
              >
                <RotateCcw size={15} color="#64748B" />
                <T.Title style={{ color: '#64748B', fontSize: 14, fontWeight: '700' }}>ล้างตัวกรอง</T.Title>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowFilterModal(false)}
                className="flex-1 py-3.5 rounded-2xl bg-emerald-600 items-center justify-center shadow-md shadow-emerald-200"
              >
                <T.Title style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>นำไปใช้</T.Title>
              </TouchableOpacity>
            </View>
          </Animated.View>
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

      <View className="px-6 pt-4 pb-2">
          {/* Phase Switcher */}
          <View className="flex-row bg-slate-100 p-1 rounded-2xl">
            <TouchableOpacity 
              onPress={() => setActivePhase(1)}
              className={`flex-1 py-3 rounded-xl items-center flex-row justify-center gap-2 ${activePhase === 1 ? 'bg-white shadow-sm' : ''}`}
            >
              <T.Label className={`font-bold ${activePhase === 1 ? 'text-green-600' : 'text-slate-500'}`}>Phase 1</T.Label>
              {phase1History.length > 0 && (
                <View className="bg-slate-200 px-1.5 rounded-md">
                    <T.Label className="text-[10px] text-slate-600">{phase1History.length}</T.Label>
                </View>
              )}
            </TouchableOpacity>
            {/* Phase 2 Tab - Only show if eligible */}
            {isEligibleP2 && (
              <TouchableOpacity 
                onPress={() => setActivePhase(2)}
                className={`flex-1 py-3 items-center rounded-2xl flex-row justify-center gap-2 ${activePhase === 2 ? 'bg-white shadow-sm border border-slate-100' : ''}`}
              >
                <T.Label className={`font-bold ${activePhase === 2 ? 'text-green-600' : 'text-slate-400'}`}>Phase 2</T.Label>
                <View className={`px-2 py-0.5 rounded-full ${activePhase === 2 ? 'bg-green-50' : 'bg-slate-100'}`}>
                  <T.Label className={`text-[10px] font-bold ${activePhase === 2 ? 'text-green-600' : 'text-slate-400'}`}>{phase2History.length}</T.Label>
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
        </View>
      ) : (
        <ScrollView 
          className="flex-1" 
          contentContainerStyle={{ padding: 24, paddingBottom: 140 }} 
          showsVerticalScrollIndicator={false}
          style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }}
        >
          {filteredData.length === 0 ? (
            <Animated.View entering={FadeInDown.duration(600)} className="items-center justify-center py-20 opacity-40">
                <Inbox size={48} color={Colors.stone500} />
                <T.Body style={{ marginTop: 16 }}>
                  {hasActiveFilters ? 'ไม่พบข้อมูลที่ตรงกับตัวกรอง' : `ยังไม่พบประวัติการประเมิน Phase ${activePhase}`}
                </T.Body>
            </Animated.View>
          ) : (
            <View style={{ gap: 16 }}>
              {filteredData.map((item, index) => {
                const isP2 = activePhase === 2;
                const displayScore = isP2 ? (item.phase2_total_score || 0) : (item.total_score || 0);
                const decision = item.decision || (displayScore > 0 ? 'accept' : 'reject');
                
                // Try to find any available timestamp from the assignment itself
                const rawDate = isP2 
                  ? (item.phase2_completed_at || item.updated_at || item.created_at || item.inserted_at) 
                  : (item.updated_at || item.created_at || item.inserted_at);
                
                // Final fallback to paper date if assignment date is missing (better than current date)
                const finalDate = rawDate || item.papers?.created_at;

                const formattedDate = finalDate ? new Date(finalDate).toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                }) : '—';

                const formattedTime = finalDate ? new Date(finalDate).toLocaleTimeString('th-TH', {
                  hour: '2-digit',
                  minute: '2-digit'
                }) : '';

                return (
                  <Animated.View
                    key={item.assignment_id || index}
                    entering={FadeInDown.delay(index * 100).duration(500)}
                    className="mb-6"
                  >
                    <View 
                      className="bg-white rounded-[32px] p-8 border border-slate-100 shadow-sm shadow-slate-200/50"
                    >
                      {/* Top Header: Code & Status */}
                      <View className="flex-row justify-between items-start mb-6">
                        <T.Label className="text-slate-400 font-bold uppercase tracking-widest">{item.papers?.paper_code || 'IT-000'}</T.Label>
                        {(() => {
                          const isReject = decision === 'reject';
                          const isRevision = decision === 'revision' || decision === 'revision_required';
                          return (
                            <View className={`px-4 py-1.5 rounded-xl flex-row items-center gap-2 ${
                              isReject ? 'bg-rose-50 border border-rose-100' : isRevision ? 'bg-amber-50 border border-amber-100' : 'bg-emerald-50 border border-emerald-100'
                            }`}>
                              {isReject ? (
                                <X size={12} color="#E11D48" />
                              ) : isRevision ? (
                                <RefreshCw size={12} color="#D97706" />
                              ) : (
                                <CheckCircle2 size={12} color="#059669" />
                              )}
                              <T.Label className={`font-bold uppercase tracking-tight text-[11px] ${
                                isReject ? 'text-rose-600' : isRevision ? 'text-amber-600' : 'text-emerald-600'
                              }`}>
                                {isReject ? 'Reject' : isRevision ? 'Revision' : 'Accept'}
                              </T.Label>
                            </View>
                          );
                        })()}
                      </View>

                      {/* Title */}
                      <T.Headline className="text-slate-900 text-lg mb-3 leading-tight" style={{ fontFamily: 'Sarabun_700Bold' }}>
                        {item.papers?.title_th || 'Untitled Paper'}
                      </T.Headline>

                      {/* Date & Time */}
                      <T.Body className="text-slate-400 text-xs mb-8" style={{ fontFamily: 'Sarabun_400Regular' }}>
                        ตรวจเมื่อ : {formattedDate} {formattedTime ? `เวลา ${formattedTime}` : ''}
                      </T.Body>

                      {/* Action Buttons */}
                      <View className="flex-row">
                        <TouchableOpacity
                          activeOpacity={0.7}
                          onPress={() => {
                            const route = activePhase === 1 ? 'ReviewPhase1' : 'ReviewPhase2';
                            navigation.navigate(route, {
                              assignmentId: item.assignment_id,
                              paperId: item.papers?.paper_code,
                              title: item.papers?.title_th,
                              readOnly: true,
                              authorName: item.papers?.users ? `${item.papers.users.first_name_th || ''} ${item.papers.users.last_name_th || ''}`.trim() : undefined,
                              authorUni: item.papers?.users?.institution || undefined,
                            });
                          }}
                          className="flex-1 py-4 border-2 border-slate-900 rounded-[24px] flex-row items-center justify-center gap-2 bg-white"
                        >
                          <Trophy size={16} color="#D97706" />
                          <T.Label className="text-slate-900 font-bold text-xs" style={{ fontFamily: 'Sarabun_700Bold' }}>ดูรายละเอียด</T.Label>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </Animated.View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
