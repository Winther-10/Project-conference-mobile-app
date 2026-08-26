import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, ScrollView, Image, ImageBackground, Platform, ActivityIndicator, Alert } from 'react-native';
import { ChevronLeft, FileCheck, Scale, Download, ChevronRight, CheckCircle2, RefreshCw, X } from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInRight, Layout } from 'react-native-reanimated';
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
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }} edges={['top']}>
      <AppHeader
        title={header.th}
        subtitle={header.en}
        leftAction={{
          icon: ChevronLeft,
          onPress: handleBack,
        }}
      />

      <ScrollView style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }} className="flex-1" contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {currentView === 'menu' && <MenuView onSelect={setCurrentView} />}
        {currentView === 'rubric' && <RubricView conferenceName={conferenceName} />}
        {currentView === 'criteria' && <CriteriaView />}
      </ScrollView>
    </SafeAreaView>
  );
};

// --- Sub-Views ---

function MenuView({ onSelect }: { onSelect: (v: GuidelineView) => void }) {
  return (
    <Animated.View 
      entering={FadeInDown.duration(600)} 
      style={{ paddingHorizontal: 24, paddingTop: 20, gap: 16 }}
    >
      <MenuCard 
        icon={FileCheck} 
        title="เกณฑ์การให้คะแนน (Rubric)" 
        desc="โครงสร้างคะแนนสำหรับการคัดเลือกบทความ" 
        onPress={() => onSelect('rubric')}
        color="#5A9E3A"
        bg="#EEF2FF"
      />
      <MenuCard 
        icon={Scale} 
        title="เกณฑ์การตัดสิน (Criteria)" 
        desc="เงื่อนไขการ Accept, Revision, Reject" 
        onPress={() => onSelect('criteria')}
        color="#F59E0B"
        bg="#FFFBEB"
      />
    </Animated.View>
  );
}

function RubricView({ conferenceName }: { conferenceName: string }) {
  const [phase, setPhase] = useState(1);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownloadPDF = async () => {
    setIsDownloading(true);
    try {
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

        <div class="section-title">1. เกณฑ์การให้คะแนนรอบคัดเลือก (Phase 1) — รวม 100 คะแนน</div>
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
            <tr>
              <td style="text-align: center; font-weight: bold;">1</td>
              <td><b>ความสำคัญของปัญหา</b></td>
              <td>ระบุปัญหาและวัตถุประสงค์ชัดเจน มีการทบทวนวรรณกรรมที่เกี่ยวข้องเพียงพอ</td>
              <td class="pts">10</td>
            </tr>
            <tr>
              <td style="text-align: center; font-weight: bold;">2</td>
              <td><b>ระเบียบวิธีวิจัย</b></td>
              <td>การออกแบบการทดลองถูกต้อง เลือกใช้เครื่องมือเหมาะสมตามหลักวิชาการ</td>
              <td class="pts">30</td>
            </tr>
            <tr>
              <td style="text-align: center; font-weight: bold;">3</td>
              <td><b>ผลการทดลองและสรุปผล</b></td>
              <td>ผลการทดลองตอบโจทย์วัตถุประสงค์ การอภิปรายผลสมเหตุสมผล</td>
              <td class="pts">40</td>
            </tr>
            <tr>
              <td style="text-align: center; font-weight: bold;">4</td>
              <td><b>การเขียนและการอ้างอิง</b></td>
              <td>ใช้ภาษาถูกต้องตามหลักวิชาการ รูปแบบอ้างอิงถูกต้อง</td>
              <td class="pts">20</td>
            </tr>
            <tr class="total-row">
              <td colspan="3" style="text-align: right; padding-right: 12px;">รวมคะแนนเต็ม (Phase 1)</td>
              <td class="pts" style="color: #065f46;">100</td>
            </tr>
          </tbody>
        </table>

        <div class="section-title">2. เกณฑ์การให้คะแนนรอบนำเสนอสด (Phase 2) — รวม 100 คะแนน</div>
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
            <tr>
              <td style="text-align: center; font-weight: bold;">1</td>
              <td><b>ความคิดสร้างสรรค์</b></td>
              <td>ความใหม่ของงานวิจัย การนำเสนอแนวคิดหรือนวัตกรรมที่น่าสนใจ</td>
              <td class="pts">20</td>
            </tr>
            <tr>
              <td style="text-align: center; font-weight: bold;">2</td>
              <td><b>วิธีดำเนินการวิจัย</b></td>
              <td>ความเหมาะสมของเครื่องมือ วิธีการทดลอง และความน่าเชื่อถือ</td>
              <td class="pts">20</td>
            </tr>
            <tr>
              <td style="text-align: center; font-weight: bold;">3</td>
              <td><b>ประโยชน์ที่ได้รับ</b></td>
              <td>การนำไปใช้ประโยชน์ได้จริง การต่อยอดเชิงวิชาการ เศรษฐกิจ หรือสังคม</td>
              <td class="pts">20</td>
            </tr>
            <tr>
              <td style="text-align: center; font-weight: bold;">4</td>
              <td><b>คุณภาพบทความวิจัย</b></td>
              <td>ความสมบูรณ์ของเนื้อหา รูปแบบการจัดพิมพ์ การใช้ภาษา</td>
              <td class="pts">20</td>
            </tr>
            <tr>
              <td style="text-align: center; font-weight: bold;">5</td>
              <td><b>การนำเสนอ/ตอบคำถาม</b></td>
              <td>ทักษะการนำเสนอ ความชัดเจน การรักษาเวลา และการตอบคำถาม</td>
              <td class="pts">20</td>
            </tr>
            <tr class="total-row">
              <td colspan="3" style="text-align: right; padding-right: 12px;">รวมคะแนนเต็ม (Phase 2)</td>
              <td class="pts" style="color: #065f46;">100</td>
            </tr>
          </tbody>
        </table>

        <div class="section-title">3. เกณฑ์การตัดสินผลการประเมิน</div>
        <div class="criteria-box c-accept">
          <b>✓ Accept (ผ่าน) [80 - 100 คะแนน]:</b> บทความสมบูรณ์ตามเกณฑ์ ไม่ต้องแก้ไขสาระสำคัญ
        </div>
        <div class="criteria-box c-revision">
          <b>↻ Revision (แก้ไข) [50 - 79 คะแนน]:</b> ต้องปรับปรุงเนื้อหาตามข้อเสนอแนะของกรรมการก่อนตีพิมพ์
        </div>
        <div class="criteria-box c-reject">
          <b>✕ Reject (ไม่ผ่าน) [ต่ำกว่า 50 คะแนน]:</b> คุณภาพไม่ถึงเกณฑ์มาตรฐาน หรือไม่ตรงกับหัวข้อของงาน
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
        window.alert('ไม่สามารถดาวน์โหลด PDF ได้: ' + (err?.message || ''));
      } else {
        Alert.alert('เกิดข้อผิดพลาด', err?.message || 'ไม่สามารถดาวน์โหลด PDF ได้');
      }
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <View style={{ paddingHorizontal: 24, paddingTop: 10 }}>
      {/* Phase Switcher */}
      <View className="flex-row bg-slate-100 p-1 rounded-2xl mb-6">
        <TouchableOpacity 
          onPress={() => setPhase(1)}
          className={`flex-1 py-3.5 rounded-xl items-center ${phase === 1 ? 'bg-white shadow-sm' : ''}`}
        >
          <T.Label className={`font-bold ${phase === 1 ? 'text-green-600' : 'text-slate-500'}`}>Phase 1 : คัดเลือก</T.Label>
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => setPhase(2)}
          className={`flex-1 py-3.5 rounded-xl items-center ${phase === 2 ? 'bg-white shadow-sm' : ''}`}
        >
          <T.Label className={`font-bold ${phase === 2 ? 'text-green-600' : 'text-slate-500'}`}>Phase 2 : นำเสนอ</T.Label>
        </TouchableOpacity>
      </View>

      <Animated.View key={`phase-${phase}`} entering={FadeInRight.duration(400)} style={{ gap: 16 }}>
        {phase === 1 ? (
          <>
            <RubricCard index="1" title="ความสำคัญของปัญหา" pts="10" desc="ระบุปัญหาและวัตถุประสงค์ชัดเจน มีการทบทวนวรรณกรรมที่เกี่ยวข้องเพียงพอ" />
            <RubricCard index="2" title="ระเบียบวิธีวิจัย" pts="30" desc="การออกแบบการทดลองถูกต้อง เลือกใช้เครื่องมือเหมาะสม" />
            <RubricCard index="3" title="ผลการทดลอง" pts="40" desc="ผลการทดลองตอบโจทย์วัตถุประสงค์ การอภิปรายผลสมเหตุสมผล" />
            <RubricCard index="4" title="การเขียนและการอ้างอิง" pts="20" desc="ใช้ภาษาถูกต้องตามหลักวิชาการ รูปแบบอ้างอิงถูกต้อง" />
          </>
        ) : (
          <>
            <RubricCard index="1" title="ความคิดสร้างสรรค์ (Creativity)" pts="20" desc="ความใหม่ของงานวิจัย การนำเสนอแนวคิดหรือนวัตกรรมที่น่าสนใจและมีความคิดริเริ่ม" />
            <RubricCard index="2" title="วิธีดำเนินการวิจัย (Methodology)" pts="20" desc="ความเหมาะสมของเครื่องมือ วิธีการทดลอง และความน่าเชื่อถือของขั้นตอนการดำเนินงาน" />
            <RubricCard index="3" title="ประโยชน์ที่ได้รับ (Usefulness)" pts="20" desc="การนำไปใช้ประโยชน์ได้จริง การต่อยอดในเชิงวิชาการ เศรษฐกิจ หรือสังคม" />
            <RubricCard index="4" title="คุณภาพบทความวิจัย (Research Paper)" pts="20" desc="ความสมบูรณ์ของเนื้อหา รูปแบบการจัดพิมพ์ การใช้ภาษา" />
            <RubricCard index="5" title="การนำเสนอ/ตอบคำถาม" pts="20" desc="ทักษะการนำเสนอ ความชัดเจน การรักษาเวลา และความสามารถในการตอบคำถามได้อย่างตรงประเด็น" highlight />
          </>
        )}
      </Animated.View>

      <TouchableOpacity
        onPress={handleDownloadPDF}
        disabled={isDownloading}
        activeOpacity={0.7}
        className="mt-10 mb-6 py-4 px-6 rounded-2xl bg-white border border-emerald-200 shadow-sm flex-row items-center justify-center gap-2.5"
      >
        {isDownloading ? (
          <>
            <ActivityIndicator size="small" color="#5A9E3A" />
            <T.Label className="text-green-600 font-bold">กำลังสร้างเอกสาร PDF...</T.Label>
          </>
        ) : (
          <>
            <Download size={18} color="#5A9E3A" />
            <T.Label className="text-green-600 font-bold text-sm">ดาวน์โหลดเกณฑ์ฉบับเต็ม (PDF)</T.Label>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
}

function CriteriaView() {
  return (
    <View style={{ paddingHorizontal: 24, paddingTop: 10 }}>
      <Animated.View entering={FadeInDown.duration(600)} style={{ gap: 20 }}>
        <T.Title className="flex-row items-center gap-2 mb-2">
           <Scale size={20} color="#5A9E3A" />
           <T.Title>เกณฑ์การตัดสิน</T.Title>
        </T.Title>

        {/* Accept Card */}
        <View 
          className="p-6 rounded-[28px] border border-emerald-100"
          style={{ backgroundColor: '#ECFDF5' }}
        >
          <View className="bg-emerald-200/50 self-start px-4 py-1.5 rounded-full mb-4">
             <T.Label className="text-emerald-700 font-bold text-[12px]">80 - 100 คะแนน</T.Label>
          </View>
          <View className="flex-row items-center gap-2 mb-3">
             <CheckCircle2 size={20} color="#059669" strokeWidth={2.5} />
             <T.Title style={{ color: '#065F46', fontSize: 18 }}>Accept (ผ่าน)</T.Title>
          </View>
          <T.Body style={{ color: '#047857', lineHeight: 22 }}>บทความสมบูรณ์ ไม่ต้องแก้ไขสาระสำคัญ อาจมีแก้คำผิดเล็กน้อย</T.Body>
        </View>

        {/* Revision Card */}
        <View 
          className="p-6 rounded-[28px] border border-amber-100"
          style={{ backgroundColor: '#FFFBEB' }}
        >
          <View className="bg-amber-200/50 self-start px-4 py-1.5 rounded-full mb-4">
             <T.Label className="text-amber-700 font-bold text-[12px]">50 - 79 คะแนน</T.Label>
          </View>
          <View className="flex-row items-center gap-2 mb-3">
             <RefreshCw size={20} color="#D97706" strokeWidth={2.5} />
             <T.Title style={{ color: '#92400E', fontSize: 18 }}>Revision (แก้ไข)</T.Title>
          </View>
          <T.Body style={{ color: '#B45309', lineHeight: 22 }}>ต้องปรับปรุงเนื้อหาตามข้อเสนอแนะของกรรมการก่อนตีพิมพ์</T.Body>
        </View>

        {/* Reject Card */}
        <View 
          className="p-6 rounded-[28px] border border-rose-100"
          style={{ backgroundColor: '#FFF1F2' }}
        >
          <View className="bg-rose-200/50 self-start px-4 py-1.5 rounded-full mb-4">
             <T.Label className="text-rose-700 font-bold text-[12px]">ต่ำกว่า 50 คะแนน</T.Label>
          </View>
          <View className="flex-row items-center gap-2 mb-3">
             <X size={20} color="#E11D48" strokeWidth={2.5} />
             <T.Title style={{ color: '#9F1239', fontSize: 18 }}>Reject (ไม่ผ่าน)</T.Title>
          </View>
          <T.Body style={{ color: '#BE123C', lineHeight: 22 }}>คุณภาพไม่ถึงเกณฑ์มาตรฐาน หรือไม่ตรงกับหัวข้อของงาน</T.Body>
        </View>
      </Animated.View>
    </View>
  );
}

// --- Helper Components ---

function MenuCard({ icon: Icon, title, desc, onPress, color, bg }: any) {
  return (
    <TouchableOpacity 
      onPress={onPress}
      activeOpacity={0.7}
      className="bg-white p-6 rounded-[32px] border border-slate-100 flex-row items-center justify-between shadow-sm"
    >
      <View className="flex-row items-center gap-4 flex-1">
        <View 
          className="w-16 h-16 rounded-[24px] items-center justify-center"
          style={{ backgroundColor: bg }}
        >
          <Icon size={28} color={color} strokeWidth={1.5} />
        </View>
        <View className="flex-1">
          <T.Title className="text-[17px] mb-1">{title}</T.Title>
          <T.Label className="text-slate-400 text-[13px]">{desc}</T.Label>
        </View>
      </View>
      <ChevronRight size={20} color="#CBD5E1" />
    </TouchableOpacity>
  );
}

function RubricCard({ index, title, pts, desc, highlight }: any) {
  return (
    <View 
      className={`bg-white p-6 rounded-[28px] border ${highlight ? 'border-green-200' : 'border-slate-100'} shadow-sm`}
    >
      <View className="flex-row justify-between items-start mb-4">
        <T.Title className="text-[16px] flex-1 pr-4">{index}. {title}</T.Title>
        <View className={`${highlight ? 'bg-green-600' : 'bg-slate-800'} px-3 py-1.5 rounded-xl`}>
          <T.Label className="text-white text-[11px] font-bold">{pts} คะแนน</T.Label>
        </View>
      </View>
      <T.Body className="text-slate-500 text-[13px] leading-relaxed">{desc}</T.Body>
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
