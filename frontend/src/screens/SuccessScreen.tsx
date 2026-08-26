import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Image } from 'react-native';
import { ShieldCheck, ArrowRight, Sparkles, Home, X, CheckCircle2 } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { T } from '../components/Typography';
import { LinearGradient } from 'expo-linear-gradient';

export default function SuccessScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute();
    const { phase = 1, paperId = 'CS-015', title = 'Blockchain for Supply Chain Transparency' } = (route.params || {}) as any;

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
            <LinearGradient
                colors={['#EEFBE7', '#FFFFFF']}
                style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 400 }}
            />
            
            {/* Close Button */}
            <View className="flex-row justify-end px-8 pt-6">
                <TouchableOpacity 
                    onPress={() => navigation.replace('MainDrawer')}
                    className="w-11 h-11 bg-white/80 rounded-full items-center justify-center border border-slate-100 shadow-sm"
                >
                    <X size={22} color="#94A3B8" />
                </TouchableOpacity>
            </View>

            <View className="flex-1 items-center justify-center px-10">
                {/* Success Icon Group with Glow */}
                <Animated.View entering={ZoomIn.duration(1000).springify()} className="mb-12">
                    <View className="w-40 h-40 items-center justify-center">
                        <LinearGradient
                            colors={['#A2CB8B', '#5A9E3A']}
                            className="w-32 h-32 rounded-full items-center justify-center shadow-2xl shadow-green-300"
                        >
                            <ShieldCheck size={64} color="white" />
                        </LinearGradient>
                        <Animated.View 
                            entering={ZoomIn.delay(800).duration(500)}
                            className="absolute bottom-4 right-4 w-12 h-12 bg-emerald-400 rounded-full items-center justify-center border-4 border-white shadow-lg"
                        >
                            <CheckCircle2 size={24} color="white" />
                        </Animated.View>
                        
                        {/* Floating Sparkles */}
                        <Animated.View entering={FadeInUp.delay(1000)} className="absolute -top-4 -left-4">
                            <Sparkles size={28} color="#A2CB8B" />
                        </Animated.View>
                    </View>
                </Animated.View>

                {/* Text Content */}
                <Animated.View entering={FadeInUp.delay(400).duration(700)} className="items-center mb-10">
                    <View className="bg-green-100 px-4 py-1.5 rounded-full mb-6">
                        <T.Label className="text-green-700 text-[10px] uppercase tracking-[3px] font-black" style={{ fontFamily: 'Sarabun_700Bold' }}>SUBMISSION CONFIRMED</T.Label>
                    </View>
                    <T.Display className="text-3xl text-slate-800 text-center mb-6 leading-tight font-black" style={{ fontFamily: 'Sarabun_700Bold' }}>Evaluation Submitted Successfully</T.Display>
                    <T.ThaiBody className="text-slate-400 text-center text-sm leading-relaxed" style={{ fontFamily: 'Sarabun_400Regular' }}>
                        {phase === 1 
                            ? `การประเมินเบื้องต้นสำหรับบทความ ${paperId} ถูกบันทึกเข้าสู่ระบบเรียบร้อยแล้ว`
                            : `ผลการตัดสินรอบชิงชนะเลิศของ ${paperId} ได้ถูกส่งไปยังคณะกรรมการกลางแล้ว`}
                    </T.ThaiBody>
                </Animated.View>

                {/* Info Card - Glassmorphism style */}
                <Animated.View 
                    entering={FadeInDown.delay(700).duration(800)}
                    className="w-full bg-white/60 p-8 rounded-[40px] border border-slate-50 mb-12 shadow-xl shadow-slate-100"
                >
                    <View className="flex-row items-center gap-5">
                        <LinearGradient
                            colors={['#EEFBE7', '#D6F5C9']}
                            className="w-14 h-14 rounded-2xl items-center justify-center border border-green-100"
                        >
                             <T.Label className="text-green-700 font-black text-lg" style={{ fontFamily: 'Sarabun_700Bold' }}>P{phase}</T.Label>
                        </LinearGradient>
                        <View className="flex-1">
                            <T.Label className="text-[10px] text-slate-300 font-bold tracking-[2px] mb-1">{paperId}</T.Label>
                            <T.Headline className="text-slate-700 text-base font-black" style={{ fontFamily: 'Sarabun_700Bold' }} numberOfLines={1}>{title}</T.Headline>
                        </View>
                    </View>
                </Animated.View>
            </View>

            {/* Action Footer */}
            <View className="p-10 pb-12">
                <Animated.View entering={FadeInUp.delay(1000).duration(600)}>
                    <TouchableOpacity
                        onPress={() => navigation.replace('MainDrawer')}
                        activeOpacity={0.8}
                        className="w-full py-5 rounded-[28px] flex-row items-center justify-center gap-3 shadow-xl shadow-green-100"
                        style={{ backgroundColor: '#C7EABB' }}
                    >
                        <Home size={20} color="#2D6B1A" />
                        <T.Label className="text-green-800 text-base font-black tracking-wide" style={{ fontFamily: 'Sarabun_700Bold' }}>RETURN TO DASHBOARD</T.Label>
                    </TouchableOpacity>
                </Animated.View>
            </View>
        </SafeAreaView>
    );
}
