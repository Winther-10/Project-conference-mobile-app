import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { User, LogOut } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { AppHeader } from '../components/AppHeader';
import { T } from '../components/Typography';
import { Colors } from '../theme/tokens';

export default function ProfileScreen() {
  const navigation = useNavigation<any>();
  const { signOut } = useAuth();
  const universityLogo = require('../../assets/bru-web-logo-en.png');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.paper }}>
      <AppHeader
        title="Profile"
        subtitle="ACCOUNT"
        logoSource={universityLogo}
        leftAction={{
          icon: User,
          onPress: () => {},
          accessibilityLabel: 'Profile',
        }}
      />

      <View className="flex-1 items-center justify-center -mt-20">
        <View className="w-32 h-32 bg-primarySoft rounded-[40px] border border-primaryBorder items-center justify-center shadow-sm shadow-stone-100 mb-6">
          <User size={64} color={Colors.primary} />
        </View>
        <T.Display className="text-2xl mb-2 tracking-tight" color={Colors.ink} lang="en">Mr. Chitcha Srisuwan</T.Display>
        <T.Body className="text-sm text-stone-500 mb-10" lang="auto">อาจารย์ (Lecturer) • Computer Science</T.Body>

        <TouchableOpacity 
          onPress={signOut}
          activeOpacity={0.7}
          className="bg-white border border-stone-200 px-8 py-4 rounded-2xl flex-row items-center gap-3 shadow-sm shadow-stone-100"
        >
          <LogOut size={22} color={Colors.danger} />
          <T.Title className="text-lg tracking-tight" color={Colors.ink}>ออกจากระบบ</T.Title>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
