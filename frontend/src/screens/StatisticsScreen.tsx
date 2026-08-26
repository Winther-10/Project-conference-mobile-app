import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Modal } from 'react-native';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { BarChart3, ChevronRight, Menu, Filter, X, RotateCcw, CheckCircle2, Layers } from 'lucide-react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { evaluatorService } from '../services/evaluatorService';
import { useAuth } from '../contexts/AuthContext';
import { Colors, Radius, Space } from '../theme/tokens';
import { T } from '../components/Typography';
import { AppHeader } from '../components/AppHeader';

type StatGroup = { total: number; completed: number; pending: number };
type Summary = { 
  phase1: StatGroup;
  phase2: StatGroup;
  total: StatGroup;
};

export default function StatisticsScreen() {
  const navigation = useNavigation<any>();
  const { session, canEvaluatePhase2 } = useAuth();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<Summary>({ 
    phase1: { total: 0, completed: 0, pending: 0 },
    phase2: { total: 0, completed: 0, pending: 0 },
    total: { total: 0, completed: 0, pending: 0 }
  });
  const [allPhase2Scores, setAllPhase2Scores] = useState<Array<{ code: string; score: number }>>([]);
  const [upcoming, setUpcoming] = useState<{ code: string; deadline: string } | null>(null);

  // Filter states
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filterPhase, setFilterPhase] = useState<'all' | 'phase1' | 'phase2'>('all');
  const [topLimit, setTopLimit] = useState<number>(5);

  const hasActiveFilters = filterPhase !== 'all' || topLimit !== 5;

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!session) return;
      setLoading(true);
      try {
        const s = await evaluatorService.fetchDashboardStats(session.user.id);
        if (!alive) return;
        setSummary(s);

        try {
          const pending = await evaluatorService.fetchPendingPhase1(session.user.id);
          if (!alive) return;
          const soonest = (pending || [])
            .filter((x: any) => x?.deadline)
            .slice()
            .sort((a: any, b: any) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())[0];
          if (soonest) {
            const paperCode = Array.isArray((soonest as any).papers) ? (soonest as any).papers[0]?.paper_code : (soonest as any).papers?.paper_code;
            setUpcoming({
              code: paperCode || '—',
              deadline: new Date(soonest.deadline).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }),
            });
          } else {
            setUpcoming(null);
          }
        } catch {
          setUpcoming(null);
        }

        if (canEvaluatePhase2) {
          const a = await evaluatorService.fetchPhase2Assignments(session.user.id);
          if (!alive) return;
          const completed = (a || [])
            .filter((x: any) => !x.isPending && typeof x.phase2_total_score === 'number')
            .sort((p: any, q: any) => (q.phase2_total_score || 0) - (p.phase2_total_score || 0))
            .map((x: any) => ({
              code: x.papers?.paper_code || '—',
              score: Math.min(100, x.phase2_total_score || 0),
            }));
          setAllPhase2Scores(completed);
        } else {
          setAllPhase2Scores([]);
        }
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [session, canEvaluatePhase2]);

  const displayedPhase2Scores = useMemo(() => {
    if (topLimit === 0) return allPhase2Scores;
    return allPhase2Scores.slice(0, topLimit);
  }, [allPhase2Scores, topLimit]);

  const getRate = (group: StatGroup) => {
    if (!group.total) return 0;
    return Math.round((group.completed / group.total) * 100);
  };

  const handleResetFilters = () => {
    setFilterPhase('all');
    setTopLimit(5);
  };

  return (
    <View className="flex-1" style={{ backgroundColor: Colors.paper }}>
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
                <T.Title className="text-lg font-bold text-slate-800">ตัวกรองรายงานสถิติ</T.Title>
              </View>
              <TouchableOpacity onPress={() => setShowFilterModal(false)} className="p-1">
                <X size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {/* Filter Phase */}
            <View className="mb-5">
              <T.Label className="text-slate-400 font-bold mb-2 ml-1 text-[11px] uppercase tracking-wider">รอบการประเมินที่แสดง</T.Label>
              <View className="flex-row flex-wrap gap-2">
                {[
                  { key: 'all', label: 'แสดงทั้งหมด' },
                  { key: 'phase1', label: 'เฉพาะ Phase 1' },
                  ...(canEvaluatePhase2 ? [{ key: 'phase2', label: 'เฉพาะ Phase 2' }] : []),
                ].map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    onPress={() => setFilterPhase(item.key as any)}
                    className="px-3.5 py-2 rounded-xl border"
                    style={{
                      backgroundColor: filterPhase === item.key ? '#059669' : '#F8FAFC',
                      borderColor: filterPhase === item.key ? '#059669' : '#E2E8F0',
                    }}
                  >
                    <T.Label
                      style={{
                        color: filterPhase === item.key ? '#FFFFFF' : '#64748B',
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

            {/* Top Scores Limit (if eligible for phase 2) */}
            {canEvaluatePhase2 && (
              <View className="mb-6">
                <T.Label className="text-slate-400 font-bold mb-2 ml-1 text-[11px] uppercase tracking-wider">จำนวนอันดับคะแนน Phase 2</T.Label>
                <View className="flex-row flex-wrap gap-2">
                  {[
                    { key: 5, label: '5 อันดับแรก (Top 5)' },
                    { key: 10, label: '10 อันดับแรก (Top 10)' },
                    { key: 0, label: 'แสดงทั้งหมด' },
                  ].map((item) => (
                    <TouchableOpacity
                      key={item.key}
                      onPress={() => setTopLimit(item.key)}
                      className="px-3.5 py-2 rounded-xl border"
                      style={{
                        backgroundColor: topLimit === item.key ? '#1E293B' : '#F8FAFC',
                        borderColor: topLimit === item.key ? '#1E293B' : '#E2E8F0',
                      }}
                    >
                      <T.Label
                        style={{
                          color: topLimit === item.key ? '#FFFFFF' : '#64748B',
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
            )}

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
        title="สถิติ"
        subtitle="STATISTICS REPORT"
        leftAction={{
          icon: Menu,
          onPress: () => navigation.dispatch(DrawerActions.openDrawer()),
          accessibilityLabel: 'Open menu'
        }}
        rightAction={{
          icon: Filter,
          onPress: () => setShowFilterModal(true),
          accessibilityLabel: 'Filter statistics'
        }}
      />

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={Colors.accent} />
        </View>
      ) : (
        <ScrollView style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }} contentContainerStyle={{ padding: Space.md, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
          {/* Active Filter Indicator */}
          {hasActiveFilters && (
            <View className="flex-row items-center justify-between mb-4 bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-100">
              <T.ThaiBody className="text-xs text-emerald-800 font-medium">
                {filterPhase !== 'all' ? `แสดง${filterPhase === 'phase1' ? 'เฉพาะ Phase 1' : 'เฉพาะ Phase 2'}` : 'กรองการแสดงผล'} · {topLimit === 0 ? 'แสดงอันดับทั้งหมด' : `Top ${topLimit}`}
              </T.ThaiBody>
              <TouchableOpacity onPress={handleResetFilters} className="flex-row items-center gap-1">
                <RotateCcw size={12} color="#059669" />
                <T.Label className="text-[11px] text-emerald-700 font-bold">ล้างค่า</T.Label>
              </TouchableOpacity>
            </View>
          )}

          <View className="space-y-6">
            {(filterPhase === 'all' || filterPhase === 'phase1') && (
              <PhaseStatCard 
                title="Phase 1: PDF Review" 
                subtitle="การประเมินบทความรอบคัดเลือก"
                stats={summary.phase1}
                rate={getRate(summary.phase1)}
                icon={<BarChart3 size={22} color="#5A9E3A" />}
                color="#5A9E3A"
              />
            )}

            {canEvaluatePhase2 && (filterPhase === 'all' || filterPhase === 'phase2') && (
              <PhaseStatCard 
                title="Phase 2: Live Pitching" 
                subtitle="การประเมินรอบนำเสนอหน้าเวที"
                stats={summary.phase2}
                rate={getRate(summary.phase2)}
                icon={<BarChart3 size={22} color="#A2CB8B" />}
                color="#A2CB8B"
              />
            )}
          </View>

          {(filterPhase === 'all' || filterPhase === 'phase1') && (
            <View className="mt-6">
              <SectionHeader titleTh="ข้อมูลสำคัญ" titleEn="Highlights" />
              <View
                className="p-5 shadow-lg shadow-green-100"
                style={{
                  backgroundColor: Colors.primarySoft,
                  borderRadius: Radius.hero,
                  borderWidth: 1,
                  borderColor: Colors.primaryBorder,
                }}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-4">
                    <T.Title style={{ color: Colors.ink }}>ใกล้ถึงกำหนดส่ง (Phase 1)</T.Title>
                    <T.Body style={{ color: Colors.stone500, marginTop: 4 }}>
                      {upcoming ? `รหัส ${upcoming.code} · ${upcoming.deadline}` : 'ยังไม่พบงานที่มีวันครบกำหนด'}
                    </T.Body>
                  </View>
                  <TouchableOpacity
                    onPress={() => navigation.navigate('Phase1Assignments')}
                    activeOpacity={0.85}
                    className="px-4 py-3 rounded-2xl flex-row items-center gap-2"
                    style={{ backgroundColor: Colors.paper, borderWidth: 1, borderColor: Colors.primaryBorder }}
                  >
                    <T.Label style={{ color: Colors.ink }}>ดูงาน</T.Label>
                    <ChevronRight size={16} color={Colors.stone500} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {canEvaluatePhase2 && (filterPhase === 'all' || filterPhase === 'phase2') && (
            <View className="mt-6">
              <SectionHeader titleTh="สรุป Phase 2" titleEn="Phase 2 snapshot" />
              <View
                className="p-5"
                style={{
                  backgroundColor: Colors.paper,
                  borderRadius: Radius.hero,
                  borderWidth: 1,
                  borderColor: Colors.stone100,
                }}
              >
                <T.Title style={{ color: Colors.ink }}>
                  คะแนนล่าสุด {topLimit === 0 ? '(ทั้งหมด)' : `(Top ${topLimit})`}
                </T.Title>
                <T.Body style={{ color: Colors.stone500, marginTop: 4 }}>แสดงเฉพาะงานที่ส่งคะแนนแล้ว</T.Body>

                {displayedPhase2Scores.length === 0 ? (
                  <View className="mt-4">
                    <T.Body style={{ color: Colors.stone500 }}>ยังไม่มีคะแนน Phase 2 ที่บันทึกไว้</T.Body>
                  </View>
                ) : (
                  <View className="mt-4">
                    {displayedPhase2Scores.map((r, idx) => (
                      <View
                        key={`${r.code}-${idx}`}
                        className="flex-row items-center justify-between py-3"
                        style={{ borderTopWidth: idx === 0 ? 0 : 1, borderTopColor: Colors.stone100 }}
                      >
                        <View className="flex-row items-center gap-3">
                          <View
                            className="w-10 h-10 items-center justify-center"
                            style={{
                              backgroundColor: Colors.stone50,
                              borderRadius: Radius.calm,
                              borderWidth: 1,
                              borderColor: Colors.stone100,
                            }}
                          >
                            <T.Title style={{ color: Colors.ink }}>{idx + 1}</T.Title>
                          </View>
                          <View>
                            <T.Title style={{ color: Colors.ink }}>{r.code}</T.Title>
                            <T.Body style={{ color: Colors.stone500 }}>คะแนนรวม</T.Body>
                          </View>
                        </View>
                        <View className="items-end">
                          <T.Title style={{ color: Colors.ink }}>{r.score}</T.Title>
                          <T.Body style={{ color: Colors.stone500 }}>/ 100</T.Body>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                <TouchableOpacity
                  className="mt-4 flex-row items-center justify-between px-4 py-4"
                  style={{
                    backgroundColor: Colors.primarySoft,
                    borderRadius: Radius.calm,
                    borderWidth: 1,
                    borderColor: Colors.primaryBorder,
                  }}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('Phase2Assignments')}
                >
                  <View className="flex-row items-center gap-3">
                    <BarChart3 size={18} color={Colors.accent} />
                    <T.Title style={{ color: Colors.ink }}>ไปยังงาน Phase 2</T.Title>
                  </View>
                  <ChevronRight size={18} color={Colors.stone500} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

function PhaseStatCard({ title, subtitle, stats, rate, icon, color }: any) {
  return (
    <View
      className="p-6 shadow-sm shadow-slate-200"
      style={{
        backgroundColor: 'white',
        borderRadius: Radius.hero,
        borderWidth: 1,
        borderColor: '#F1F5F9',
      }}
    >
      <View className="flex-row items-center justify-between mb-6">
        <View className="flex-row items-center gap-4">
          <View
            className="w-12 h-12 items-center justify-center rounded-2xl"
            style={{ backgroundColor: `${color}10`, borderWidth: 1, borderColor: `${color}20` }}
          >
            {icon}
          </View>
          <View>
            <T.Title className="text-slate-800">{title}</T.Title>
            <T.Body className="text-slate-400 text-xs">{subtitle}</T.Body>
          </View>
        </View>
        <View className="items-end">
          <T.Headline style={{ color }}>{rate}%</T.Headline>
          <T.Label className="text-slate-400">PROGRESS</T.Label>
        </View>
      </View>

      <View className="flex-row gap-4">
        <StatPill label="ทั้งหมด" value={stats.total} tone="neutral" />
        <StatPill label="เสร็จแล้ว" value={stats.completed} tone="success" />
        <StatPill label="ค้างอยู่" value={stats.pending} tone="warning" />
      </View>
    </View>
  );
}

function SectionHeader({ titleTh, titleEn }: { titleTh: string; titleEn: string }) {
  return (
    <View className="mb-4 px-1 mt-2">
      <T.ThaiTitle className="text-slate-800">{titleTh}</T.ThaiTitle>
      <T.Label className="text-slate-400">{titleEn}</T.Label>
    </View>
  );
}

function StatPill({ label, value, tone }: { label: string; value: number; tone: 'neutral' | 'success' | 'warning' }) {
  const bg =
    tone === 'success' ? '#F0FDF4' : tone === 'warning' ? '#FFF7ED' : '#F8FAFC';
  const border =
    tone === 'success' ? '#DCFCE7' : tone === 'warning' ? '#FFEDD5' : '#F1F5F9';
  const ink =
    tone === 'success' ? '#16A34A' : tone === 'warning' ? '#EA580C' : '#475569';

  return (
    <View
      className="flex-1 px-4 py-4"
      style={{
        backgroundColor: bg,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: border,
      }}
    >
      <T.Headline style={{ color: ink, fontSize: 18 }}>{value}</T.Headline>
      <T.Label className="text-slate-400 mt-1">{label}</T.Label>
    </View>
  );
}

