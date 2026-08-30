import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, ScrollView, Image, ImageBackground, Platform, ActivityIndicator, Alert } from 'react-native';
import { ChevronLeft, FileCheck, Scale, Download, ChevronRight, CheckCircle2, RefreshCw, X } from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useNavigation } from '@react-navigation/native';
import { AppHeader } from '../components/AppHeader';
import { T } from '../components/Typography';
import { Colors, Radius, Space } from '../theme/tokens';
import { supabase } from '../lib/supabase';

type GuidelineView = 'menu' | 'rubric' | 'criteria';

export const GuidelinesTab = ({ onBack }: { onBack: () => void }) => {
  const [currentView, setCurrentView] = useState<GuidelineView>('menu');
  const [conferenceName, setConferenceName] = useState('BRICC Festival 2027');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data } = await supabase.from('system_settings').select('config_json').single();
        if (data?.config_json?.conference?.name) {
          setConferenceName(data.config_json.conference.name);
        }
      } catch (e) {}
    };
    loadSettings();
  }, []);

  const handleBack = () => {
    if (currentView === 'menu') {
      onBack();
    } else {
      setCurrentView('menu');
    }
  };

  const getHeaderTitle = () => {
    switch (currentView) {
      case 'rubric': return { th: 'เกณฑ์การให้คะแนน', en: 'RUBRIC' };
      case 'criteria': return { th: 'เกณฑ์การตัดสิน', en: 'CRITERIA' };
      default: return { th: 'เกณฑ์การประเมิน', en: 'GUIDELINES' };
    }
  };

  const header = getHeaderTitle();

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <AppHeader
        title={header.th}
        subtitle={header.en}
        leftAction={{
          icon: ChevronLeft,
          onPress: handleBack,
        }}
      />

      <ScrollView style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }} className="flex-1" contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        {currentView === 'menu' && <MenuView onSelect={setCurrentView} />}
        {currentView === 'rubric' && <RubricView conferenceName={conferenceName} />}
        {currentView === 'criteria' && <CriteriaView />}
      </ScrollView>
    </View>
  );
};

// --- Sub-Views ---

function MenuView({ onSelect }: { onSelect: (v: GuidelineView) => void }) {
  return (
    <View 
      style={{ paddingHorizontal: 24, paddingTop: 20, gap: 16 }}
    >
      <MenuCard 
        icon={FileCheck} 
        title="เกณฑ์การให้คะแนน (Rubric)" 
        desc="โครงสร้างคะแนนสำหรับการคัดเลือกบทความ" 
        onPress={() => onSelect('rubric')}
        color="#059669"
        bg="#D1FAE5"
      />
      <MenuCard 
        icon={Scale} 
        title="เกณฑ์การตัดสิน (Criteria)" 
        desc="เงื่อนไขการ Accept, Revision, Reject" 
        onPress={() => onSelect('criteria')}
        color="#D97706"
        bg="#FEF3C7"
      />
    </View>
  );
}

function RubricView({ conferenceName }: { conferenceName: string }) {
  const [phase, setPhase] = useState(1);
  const [isDownloading, setIsDownloading] = useState(false);
  const [rubric1, setRubric1] = useState([
    { i: '1', t: 'ความสำคัญของปัญหา', p: '10', d: 'ระบุปัญหาและวัตถุประสงค์ชัดเจน มีการทบทวนวรรณกรรมที่เกี่ยวข้องเพียงพอ' },
    { i: '2', t: 'ระเบียบวิธีวิจัย', p: '30', d: 'การออกแบบการทดลองถูกต้อง เลือกใช้เครื่องมือเหมาะสม' },
    { i: '3', t: 'ผลการทดลอง', p: '40', d: 'ผลการทดลองตอบโจทย์วัตถุประสงค์ การอภิปรายผลสมเหตุสมผล' },
    { i: '4', t: 'การเขียนและการอ้างอิง', p: '20', d: 'ใช้ภาษาถูกต้องตามหลักวิชาการ รูปแบบอ้างอิงถูกต้อง' },
  ]);
  const [rubric2, setRubric2] = useState([
    { i: '1', t: 'ความคิดสร้างสรรค์ (Creativity)', p: '20', d: 'ความใหม่ของงานวิจัย การนำเสนอแนวคิดหรือนวัตกรรมที่น่าสนใจและมีความคิดริเริ่ม' },
    { i: '2', t: 'วิธีดำเนินการวิจัย (Methodology)', p: '20', d: 'ความเหมาะสมของเครื่องมือ วิธีการทดลอง และความน่าเชื่อถือของขั้นตอนการดำเนินงาน' },
    { i: '3', t: 'ประโยชน์ที่ได้รับ (Usefulness)', p: '20', d: 'การนำไปใช้ประโยชน์ได้จริง การต่อยอดในเชิงวิชาการ เศรษฐกิจ หรือสังคม' },
    { i: '4', t: 'คุณภาพบทความวิจัย (Research Paper)', p: '20', d: 'ความสมบูรณ์ของเนื้อหา รูปแบบการจัดพิมพ์ การใช้ภาษา' },
    { i: '5', t: 'การนำเสนอ/ตอบคำถาม', p: '20', d: 'ทักษะการนำเสนอ ความชัดเจน การรักษาเวลา และความสามารถในการตอบคำถามได้อย่างตรงประเด็น' },
  ]);

  useEffect(() => {
    const loadCriteria = async () => {
      try {
        const { evaluatorService } = await import('../services/evaluatorService');
        const critConfig = await evaluatorService.fetchEvaluationCriteria();
        if (critConfig?.phase1 && critConfig.phase1.length > 0) {
          setRubric1(critConfig.phase1.map((c, idx) => ({
            i: String(idx + 1),
            t: c.label,
            p: String(c.max_score),
            d: c.desc || ''
          })));
        }
        if (critConfig?.phase2 && critConfig.phase2.length > 0) {
          setRubric2(critConfig.phase2.map((c, idx) => ({
            i: String(idx + 1),
            t: c.label,
            p: String(c.max_score),
            d: c.desc || ''
          })));
        }
      } catch (e) {
        console.log('Error loading dynamic criteria in mobile guidelines:', e);
      }
    };
    loadCriteria();
  }, []);

  const totalPhase1 = rubric1.reduce((sum, r) => sum + (parseInt(r.p) || 0), 0);
  const totalPhase2 = rubric2.reduce((sum, r) => sum + (parseInt(r.p) || 0), 0);

  const handleDownloadPDF = async () => {
    setIsDownloading(true);
    try {
      const rows1 = rubric1.map(r => `
        <tr>
          <td style="text-align: center; font-weight: bold;">${r.i}</td>
          <td><b>${r.t}</b></td>
          <td>${r.d}</td>
          <td class="pts">${r.p}</td>
        </tr>
      `).join('');

      const rows2 = rubric2.map(r => `
        <tr>
          <td style="text-align: center; font-weight: bold;">${r.i}</td>
          <td><b>${r.t}</b></td>
          <td>${r.d}</td>
          <td class="pts">${r.p}</td>
        </tr>
      `).join('');

      const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>เกณฑ์การประเมินบทความวิจัย - ${conferenceName}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700;800&display=swap');
          body { font-family: 'Sarabun', Arial, sans-serif; padding: 28px; color: #1e293b; line-height: 1.5; }
          .header { text-align: center; margin-bottom: 24px; border-bottom: 2.5px solid #5A9E3A; padding-bottom: 16px; }
          .title { font-size: 18px; font-weight: 800; color: #0f172a; margin: 0 0 6px; }
          .subtitle { font-size: 14px; color: #5A9E3A; font-weight: 700; margin: 0; }
          .section-title { font-size: 15px; font-weight: 800; color: #0f172a; margin-top: 20px; margin-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 12px; }
          th { background: #f1f5f9; border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; font-weight: 700; color: #334155; }
          td { border: 1px solid #e2e8f0; padding: 8px 10px; vertical-align: top; }
          .pts { font-weight: 800; text-align: center; width: 80px; color: #0f172a; background: #f8fafc; }
          .total-row { background: #ecfdf5; font-weight: 800; color: #065f46; }
          .criteria-box { border-radius: 10px; padding: 12px 14px; margin-bottom: 10px; font-size: 12px; }
          .c-accept { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; }
          .c-revision { background: #fffbeb; border: 1px solid #fde68a; color: #92400e; }
          .c-reject { background: #fff1f2; border: 1px solid #fecdd3; color: #9f1239; }
          .footer { text-align: center; margin-top: 28px; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 12px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="title">${conferenceName}</h1>
          <p class="subtitle">เกณฑ์มาตรฐานการประเมินบทความวิจัยสำหรับผู้ทรงคุณวุฒิ (Reviewer Guidelines)</p>
        </div>

        <div class="section-title">1. เกณฑ์การให้คะแนนรอบคัดเลือก (Phase 1) — รวม ${totalPhase1} คะแนน</div>
        <table>
          <thead>
            <tr>
              <th style="width: 35px; text-align: center;">ลำดับ</th>
              <th style="width: 180px;">หัวข้อเกณฑ์การประเมิน</th>
              <th>คำอธิบายเกณฑ์และรายละเอียด</th>
              <th class="pts">คะแนน</th>
            </tr>
          </thead>
          <tbody>
            ${rows1}
            <tr class="total-row">
              <td colspan="3" style="text-align: right; padding-right: 12px;">รวมคะแนนเต็ม (Phase 1)</td>
              <td class="pts" style="color: #065f46;">${totalPhase1}</td>
            </tr>
          </tbody>
        </table>

        <div class="section-title">2. เกณฑ์การให้คะแนนรอบนำเสนอสด (Phase 2) — รวม ${totalPhase2} คะแนน</div>
        <table>
          <thead>
            <tr>
              <th style="width: 35px; text-align: center;">ลำดับ</th>
              <th style="width: 180px;">หัวข้อเกณฑ์การประเมิน</th>
              <th>คำอธิบายเกณฑ์และรายละเอียด</th>
              <th class="pts">คะแนน</th>
            </tr>
          </thead>
          <tbody>
            ${rows2}
            <tr class="total-row">
              <td colspan="3" style="text-align: right; padding-right: 12px;">รวมคะแนนเต็ม (Phase 2)</td>
              <td class="pts" style="color: #065f46;">${totalPhase2}</td>
            </tr>
          </tbody>
        </table>

        <div class="section-title">3. เกณฑ์การตัดสินผลการประเมิน</div>
        <div class="criteria-box c-accept">
          <b>Accept (ผ่าน) [80 - 100 คะแนน] :</b> บทความสมบูรณ์ตามเกณฑ์ ไม่ต้องแก้ไขสาระสำคัญ
        </div>
        <div class="criteria-box c-revision">
          <b>Revision (แก้ไข) [50 - 79 คะแนน] :</b> ต้องปรับปรุงเนื้อหาตามข้อเสนอแนะของกรรมการก่อนตีพิมพ์
        </div>
        <div class="criteria-box c-reject">
          <b>Reject (ไม่ผ่าน) [ต่ำกว่า 50 คะแนน] :</b> คุณภาพไม่ถึงเกณฑ์มาตรฐาน หรือไม่ตรงกับหัวข้อของงาน
        </div>

        <div class="footer">
          สถาบันวิจัยและพัฒนา มหาวิทยาลัยราชภัฏบุรีรัมย์ • เอกสารเกณฑ์การประเมินบทความวิจัย
        </div>
      </body>
      </html>`;

      if (Platform.OS === 'web') {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(html);
          printWindow.document.close();
          printWindow.focus();
          setTimeout(() => {
            printWindow.print();
          }, 300);
        }
      } else {
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
        } else {
          Alert.alert('สำเร็จ', 'สร้างเอกสาร PDF เรียบร้อยแล้ว');
        }
      }
    } catch (err: any) {
      console.error('PDF generation error:', err);
      if (Platform.OS === 'web') {
        window.alert('ไม่สามารถดาวน์โหลด PDF ได้ : ' + (err?.message || ''));
      } else {
        Alert.alert('เกิดข้อผิดพลาด', err?.message || 'ไม่สามารถดาวน์โหลด PDF ได้');
      }
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <View style={{ paddingHorizontal: 24, paddingTop: 10 }}>
      {/* Section 1: Phase 1 Criteria */}
      <View className="mt-2 mb-4 px-1">
        <View className="flex-row items-center gap-2.5 mb-2">
          <View className="w-8 h-8 rounded-xl bg-emerald-100 items-center justify-center shrink-0">
            <FileCheck size={16} color="#059669" />
          </View>
          <T.Headline
            className="text-[16px] font-bold text-slate-800 flex-1 min-w-0"
            style={{ fontFamily: 'Sarabun_700Bold' }}
            numberOfLines={1}
            adjustsFontSizeToFit={true}
            minimumFontScale={0.8}
          >
            เกณฑ์รอบคัดเลือก (Phase 1)
          </T.Headline>
        </View>
        <View className="self-start px-3 py-1 bg-emerald-50 rounded-xl border border-emerald-200" style={{ marginLeft: 42 }}>
          <T.Label className="text-xs font-bold text-emerald-700" style={{ fontFamily: 'Sarabun_700Bold' }}>
            คะแนนเต็มรวม : {totalPhase1} คะแนน
          </T.Label>
        </View>
      </View>

      <View style={{ gap: 14, marginBottom: 32 }}>
        {rubric1.map((r) => (
          <RubricCard key={r.i} index={r.i} title={r.t} pts={r.p} desc={r.d} />
        ))}
      </View>

      {/* Section 2: Phase 2 Criteria */}
      <View className="mb-4 px-1">
        <View className="flex-row items-center gap-2.5 mb-2">
          <View className="w-8 h-8 rounded-xl bg-teal-100 items-center justify-center shrink-0">
            <FileCheck size={16} color="#0D9488" />
          </View>
          <T.Headline
            className="text-[16px] font-bold text-slate-800 flex-1 min-w-0"
            style={{ fontFamily: 'Sarabun_700Bold' }}
            numberOfLines={1}
            adjustsFontSizeToFit={true}
            minimumFontScale={0.8}
          >
            เกณฑ์รอบนำเสนอ (Phase 2)
          </T.Headline>
        </View>
        <View className="self-start px-3 py-1 bg-teal-50 rounded-xl border border-teal-200" style={{ marginLeft: 42 }}>
          <T.Label className="text-xs font-bold text-teal-700" style={{ fontFamily: 'Sarabun_700Bold' }}>
            คะแนนเต็มรวม : {totalPhase2} คะแนน
          </T.Label>
        </View>
      </View>

      <View style={{ gap: 14 }}>
        {rubric2.map((r) => (
          <RubricCard key={r.i} index={r.i} title={r.t} pts={r.p} desc={r.d} />
        ))}
      </View>

      <TouchableOpacity
        onPress={handleDownloadPDF}
        disabled={isDownloading}
        activeOpacity={0.7}
        className="mt-8 mb-6 py-4 px-6 rounded-[24px] bg-white border border-emerald-200 shadow-sm flex-row items-center justify-center gap-2.5"
      >
        {isDownloading ? (
          <>
            <ActivityIndicator size="small" color="#5A9E3A" />
            <T.Label className="text-green-700 font-bold" style={{ fontFamily: 'Sarabun_700Bold' }}>กำลังสร้างเอกสาร PDF...</T.Label>
          </>
        ) : (
          <>
            <Download size={18} color="#5A9E3A" />
            <T.Label className="text-green-700 font-bold text-sm" style={{ fontFamily: 'Sarabun_700Bold' }}>ดาวน์โหลดเกณฑ์ฉบับเต็ม (PDF)</T.Label>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
}

function CriteriaView() {
  return (
    <View style={{ paddingHorizontal: 24, paddingTop: 10 }}>
      <View style={{ gap: 18 }}>
        <View className="flex-row items-center gap-2 mb-1">
          <Scale size={20} color="#5A9E3A" />
          <T.Title className="text-slate-800 font-bold text-base" style={{ fontFamily: 'Sarabun_700Bold' }}>เกณฑ์การตัดสิน</T.Title>
        </View>

        {/* Accept Card */}
        <View 
          className="p-6 rounded-[32px] border border-emerald-100"
          style={{ backgroundColor: '#ECFDF5' }}
        >
          <View className="bg-emerald-200/50 self-start px-3.5 py-1 rounded-full mb-3.5">
            <T.Label className="text-emerald-800 font-bold text-[11px]" style={{ fontFamily: 'Sarabun_700Bold' }}>80 - 100 คะแนน</T.Label>
          </View>
          <View className="flex-row items-center gap-2 mb-2.5">
            <CheckCircle2 size={18} color="#059669" strokeWidth={2.5} />
            <T.Title style={{ color: '#065F46', fontSize: 16, fontFamily: 'Sarabun_700Bold' }}>Accept (ผ่าน)</T.Title>
          </View>
          <T.Body style={{ color: '#047857', lineHeight: 22, fontFamily: 'Sarabun_400Regular' }}>บทความสมบูรณ์ ไม่ต้องแก้ไขสาระสำคัญ อาจมีแก้คำผิดเล็กน้อย</T.Body>
        </View>

        {/* Revision Card */}
        <View 
          className="p-6 rounded-[32px] border border-amber-100"
          style={{ backgroundColor: '#FFFBEB' }}
        >
          <View className="bg-amber-200/50 self-start px-3.5 py-1 rounded-full mb-3.5">
            <T.Label className="text-amber-800 font-bold text-[11px]" style={{ fontFamily: 'Sarabun_700Bold' }}>50 - 79 คะแนน</T.Label>
          </View>
          <View className="flex-row items-center gap-2 mb-2.5">
            <RefreshCw size={18} color="#D97706" strokeWidth={2.5} />
            <T.Title style={{ color: '#92400E', fontSize: 16, fontFamily: 'Sarabun_700Bold' }}>Revision (แก้ไข)</T.Title>
          </View>
          <T.Body style={{ color: '#B45309', lineHeight: 22, fontFamily: 'Sarabun_400Regular' }}>ต้องปรับปรุงเนื้อหาตามข้อเสนอแนะของกรรมการก่อนตีพิมพ์</T.Body>
        </View>

        {/* Reject Card */}
        <View 
          className="p-6 rounded-[32px] border border-rose-100"
          style={{ backgroundColor: '#FFF1F2' }}
        >
          <View className="bg-rose-200/50 self-start px-3.5 py-1 rounded-full mb-3.5">
            <T.Label className="text-rose-800 font-bold text-[11px]" style={{ fontFamily: 'Sarabun_700Bold' }}>ต่ำกว่า 50 คะแนน</T.Label>
          </View>
          <View className="flex-row items-center gap-2 mb-2.5">
            <X size={18} color="#E11D48" strokeWidth={2.5} />
            <T.Title style={{ color: '#9F1239', fontSize: 16, fontFamily: 'Sarabun_700Bold' }}>Reject (ไม่ผ่าน)</T.Title>
          </View>
          <T.Body style={{ color: '#BE123C', lineHeight: 22, fontFamily: 'Sarabun_400Regular' }}>คุณภาพไม่ถึงเกณฑ์มาตรฐาน หรือไม่ตรงกับหัวข้อของงาน</T.Body>
        </View>
      </View>
    </View>
  );
}

// --- Helper Components ---

function MenuCard({ icon: Icon, title, desc, onPress, color, bg }: any) {
  return (
    <TouchableOpacity 
      onPress={onPress}
      activeOpacity={0.7}
      className="bg-white p-5 rounded-[32px] border border-slate-100 flex-row items-center justify-between shadow-sm"
    >
      <View className="flex-row items-center gap-4 flex-1">
        <View 
          className="w-14 h-14 rounded-2xl items-center justify-center border border-slate-100 shrink-0"
          style={{ backgroundColor: bg }}
        >
          <Icon size={24} color={color} strokeWidth={2} />
        </View>
        <View className="flex-1 min-w-0 pr-2">
          <T.Title className="text-[16px] font-bold mb-0.5" style={{ fontFamily: 'Sarabun_700Bold' }}>{title}</T.Title>
          <T.Label className="text-slate-400 text-[12px]" numberOfLines={1} style={{ fontFamily: 'Sarabun_400Regular' }}>{desc}</T.Label>
        </View>
      </View>
      <ChevronRight size={18} color="#CBD5E1" />
    </TouchableOpacity>
  );
}

function RubricCard({ index, title, pts, desc }: any) {
  return (
    <View
      className="bg-white p-5 rounded-[28px] border border-slate-200/80 shadow-xs"
    >
      <View className="flex-row justify-between items-start mb-3 flex-wrap gap-2">
        <T.Title className="text-[15px] font-bold flex-1 min-w-[170px] pr-2 text-slate-800" style={{ fontFamily: 'Sarabun_700Bold' }}>
          {index}. {title}
        </T.Title>
        <View className="bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl shrink-0">
          <T.Label className="text-emerald-700 text-[11px] font-bold" style={{ fontFamily: 'Sarabun_700Bold' }}>
            {pts} คะแนน
          </T.Label>
        </View>
      </View>
      <T.Body className="text-slate-500 text-[13px] leading-relaxed" style={{ fontFamily: 'Sarabun_400Regular' }}>
        {desc}
      </T.Body>
    </View>
  );
}

function CriteriaItem({ label, color, desc, last }: any) {
  return (
    <View className={`flex-row items-start gap-4 ${last ? '' : 'mb-6 pb-6 border-b border-slate-50'}`}>
      <View style={{ width: 4, height: 40, borderRadius: 2, backgroundColor: color }} />
      <View className="flex-1">
        <T.Title style={{ color: color, fontSize: 15, marginBottom: 2 }}>{label}</T.Title>
        <T.Body className="text-slate-500 text-[13px]">{desc}</T.Body>
      </View>
    </View>
  );
}
