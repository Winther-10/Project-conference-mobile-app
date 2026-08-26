import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Platform } from 'react-native';
import { FileText, CircleDot, Circle, ChevronLeft } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../components/AppHeader';
import { T } from '../components/Typography';
import { Colors } from '../theme/tokens';

export default function ReviewConsoleScreen() {
  const navigation = useNavigation<any>();
  const [score1, setScore1] = useState(0);
  const [score2, setScore2] = useState(0);
  const [decision, setDecision] = useState('');
  const universityLogo = require('../../assets/bru-web-logo-en.png');

  const total = score1 + score2;

  const CustomSlider = ({ label, value, max, onChange }: any) => (
    <View className="mb-6">
      <View className="flex-row justify-between mb-2">
        <Text className="font-bold text-stone-800">{label}</Text>
        <Text className="font-bold text-primary text-base">{value}</Text>
      </View>
      <View className="w-full h-2 bg-stone-200 rounded-full overflow-hidden relative mb-4">
        <View className="absolute top-0 left-0 bottom-0 bg-primary rounded-full" style={{ width: `${(value/max)*100}%` }} />
      </View>
      <View className="flex-row items-center justify-between">
         <TouchableOpacity onPress={() => onChange(Math.max(0, value - 1))} className="bg-stone-50 px-4 py-2 rounded-lg border border-stone-100" activeOpacity={0.9}><Text className="font-bold text-lg text-stone-800">-</Text></TouchableOpacity>
         <TouchableOpacity onPress={() => onChange(Math.min(max, value + 1))} className="bg-stone-50 px-4 py-2 rounded-lg border border-stone-100" activeOpacity={0.9}><Text className="font-bold text-lg text-stone-800">+</Text></TouchableOpacity>
      </View>
    </View>
  );

  const RadioOption = ({ title, value, colorClass, borderClass, bgClass, activeColor }: any) => {
    const isSelected = decision === value;
    return (
      <TouchableOpacity 
        onPress={() => setDecision(value)}
        activeOpacity={0.7}
        className={`mb-3 p-4 rounded-2xl border flex-row items-center gap-3 ${isSelected ? `${bgClass} ${borderClass}` : 'bg-white border-slate-200'}`}
        style={{ borderWidth: isSelected ? 2 : 1 }}
      >
        {isSelected ? <CircleDot size={20} color={activeColor} /> : <Circle size={20} color="#94a3b8" />}
        <Text className={`font-medium ${isSelected ? `font-bold ${colorClass}` : 'text-slate-800'}`}>{title}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.paper }} edges={['bottom']}>
      <AppHeader
        title="CS-009"
        subtitle="CONSOLE"
        logoSource={universityLogo}
        leftAction={{
          icon: ChevronLeft,
          onPress: () => navigation.goBack(),
          accessibilityLabel: 'Go back',
        }}
        rightAction={{
          icon: FileText,
          onPress: () => {},
          accessibilityLabel: 'Open PDF',
        }}
      />

      <ScrollView style={Platform.OS === 'web' ? ({ flex: 1, overflowY: 'auto' } as any) : { flex: 1 }} className="flex-1" contentContainerStyle={{ padding: 20 }}>
        
        <View className="p-5 bg-primarySoft rounded-[20px] border border-primaryBorder flex-row justify-between items-center mb-6">
          <T.Title className="text-sm leading-tight" color={Colors.primary}>คะแนนรวม{`\n`}(Total Score)</T.Title>
          <T.Display className="text-[32px]" color={Colors.primary} lang="en">{total} / 100</T.Display>
        </View>

        <T.Title className="text-lg mb-4" color={Colors.ink}>เกณฑ์การให้คะแนน</T.Title>

        <CustomSlider label="1. ความสำคัญของปัญหา (10)" value={score1} max={10} onChange={setScore1} />
        <CustomSlider label="2. ระเบียบวิธีวิจัย (30)" value={score2} max={30} onChange={setScore2} />

        <T.Title className="text-base mb-2 mt-4" color={Colors.ink}>ข้อเสนอแนะ (Comments)</T.Title>
        <TextInput 
          multiline 
          numberOfLines={4}
          placeholder="พิมพ์ข้อเสนอแนะเพื่อให้ผู้แต่งแก้ไข..."
          placeholderTextColor="#94a3b8"
          className="w-full bg-white border border-stone-200 rounded-[16px] p-4 text-stone-900 h-32 mb-6"
          textAlignVertical="top"
        />

        <T.Title className="text-base mb-2 mt-2" color={Colors.ink}>จุดตัดสินใจ (Decision)</T.Title>
        
        <RadioOption title="Accept (ผ่าน)" value="accept" activeColor="#10b981" colorClass="text-emerald-700" borderClass="border-emerald-500" bgClass="bg-emerald-50" />
        <RadioOption title="Minor Revision (แก้เล็กน้อย)" value="minor" activeColor="#f59e0b" colorClass="text-amber-700" borderClass="border-amber-500" bgClass="bg-amber-50" />
        <RadioOption title="Major Revision (แก้หลัก)" value="major" activeColor="#ea580c" colorClass="text-orange-700" borderClass="border-orange-500" bgClass="bg-orange-50" />
        <RadioOption title="Reject (ไม่ผ่าน)" value="reject" activeColor="#ef4444" colorClass="text-rose-700" borderClass="border-rose-500" bgClass="bg-rose-50" />

        <TouchableOpacity 
          onPress={() => navigation.goBack()}
          disabled={!decision}
          activeOpacity={0.8}
          className={`w-full py-4 rounded-[16px] mt-8 mb-10 items-center justify-center ${decision ? 'bg-primary' : 'bg-stone-200'}`}
        >
          <T.Title className="text-base" color={'white'}>ส่งผลการประเมิน (Submit)</T.Title>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}
