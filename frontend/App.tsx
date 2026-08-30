import './global.css';
import 'react-native-gesture-handler';
import React from 'react';
import { 
  NavigationContainer, 
  DefaultTheme 
} from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator, DrawerContentScrollView } from '@react-navigation/drawer';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Image, Platform, Alert } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  Home, History, Settings as SettingsIcon, 
  LogOut, Bell, BarChart3, HelpCircle, Info, FileCheck,
  FileText, Award
} from 'lucide-react-native';
import { 
  useFonts, 
  Sarabun_400Regular,
  Sarabun_500Medium,
  Sarabun_600SemiBold,
  Sarabun_700Bold
} from '@expo-google-fonts/sarabun';
import { 
  Lato_400Regular,
  Lato_700Bold,
  Lato_900Black
} from '@expo-google-fonts/lato';

import LoginScreen from './src/screens/LoginScreen';
import HubScreen from './src/screens/HubScreen';
import Phase1AssignmentsScreen from './src/screens/Phase1AssignmentsScreen';
import Phase2AssignmentsScreen from './src/screens/Phase2AssignmentsScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import EvaluationPhase1Screen from './src/screens/EvaluationPhase1Screen';
import EvaluationFormPhase1Screen from './src/screens/EvaluationFormPhase1Screen';
import ReviewPhase2Screen from './src/screens/ReviewPhase2Screen';
import SuccessScreen from './src/screens/SuccessScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import { LinearGradient } from 'expo-linear-gradient';
import StatisticsScreen from './src/screens/StatisticsScreen';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { NotificationProvider } from './src/contexts/NotificationContext';
import { authService } from './src/services/authService';
import { Colors, Radius, Typography } from './src/theme/tokens';
import { supabase } from './src/lib/supabase';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: Colors.paper,
    primary: Colors.accent,
    text: Colors.ink,
    card: Colors.paper,
    border: Colors.stone100,
  },
};

function CustomDrawerContent(props: any) {
  const { signOut: contextSignOut } = useAuth();
  const [conferenceName, setConferenceName] = React.useState('BRU · BRICC');
  const [conferenceSubtitle, setConferenceSubtitle] = React.useState('ระบบประเมินบทความ');
  
  React.useEffect(() => {
    let isMounted = true;
    async function loadSettings() {
      try {
        const { data } = await supabase.from('system_settings').select('config_json').single();
        if (data?.config_json?.conference && isMounted) {
          const conf = data.config_json.conference;
          if (conf.name) setConferenceName(conf.name);
          const sub = conf.theme || conf.subtitle || (conf.year ? `ระบบประเมินบทความ · ${conf.year}` : 'ระบบประเมินบทความ');
          if (sub) setConferenceSubtitle(sub);
        }
      } catch (err) {}
    }
    loadSettings();
    return () => { isMounted = false; };
  }, []);

  const getActiveRouteName = (state: any): string | undefined => {
    if (!state || !state.routes) return undefined;
    const route = state.routes[state.index];
    if (route.state) {
      return getActiveRouteName(route.state);
    }
    return route.name;
  };
  
  const activeRouteName = getActiveRouteName(props.state);

  return (
    <View style={{ flex: 1, backgroundColor: Colors.paper }}>
      <LinearGradient colors={[Colors.primary, Colors.accent]} style={{ paddingHorizontal: 24, paddingTop: 48, paddingBottom: 32 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 8 }}>
          <View style={{ width: 56, height: 56, backgroundColor: '#FFFFFF', borderRadius: 16, alignItems: 'center', justifyContent: 'center', padding: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' }}>
            <Image
              source={require('./assets/bru-web-logo-en.png')}
              resizeMode="contain"
              style={{ width: '100%', height: '100%' }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#FFFFFF', lineHeight: 22, fontFamily: Typography.en.display, fontSize: 16 }} numberOfLines={2}>
              {conferenceName}
            </Text>
            <Text style={{ fontFamily: Typography.thai.semibold, fontSize: 13, color: 'rgba(255,255,255,0.9)', marginTop: 2 }} numberOfLines={2}>
              {conferenceSubtitle}
            </Text>
          </View>
        </View>
      </LinearGradient>

      <DrawerContentScrollView {...props} contentContainerStyle={{ paddingTop: 20 }} showsVerticalScrollIndicator={false}>
        <DrawerItem icon={Home} label="หน้าหลัก (Hub)" active={activeRouteName === 'Hub'} onPress={() => props.navigation.navigate('MainTabs', { screen: 'Hub' })} />
        
        <View style={{ paddingHorizontal: 24, marginTop: 28, marginBottom: 12 }}>
            <Text style={{ fontSize: 12, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 2, fontFamily: 'Lato_700Bold' }}>Assessment Tasks</Text>
            <View style={{ height: 2, backgroundColor: '#F8FAFC', width: 32, marginTop: 6 }} />
        </View>

        <DrawerItem
          icon={FileText}
          label="รายการประเมิน Phase 1"
          active={activeRouteName === 'Phase1Assignments'}
          onPress={() => props.navigation.getParent?.()?.navigate?.('Phase1Assignments')}
        />
        <DrawerItem
          icon={Award}
          label="รายการประเมิน Phase 2"
          active={activeRouteName === 'Phase2Assignments'}
          onPress={() => props.navigation.getParent?.()?.navigate?.('Phase2Assignments')}
        />

        <View style={{ paddingHorizontal: 24, marginTop: 28, marginBottom: 12 }}>
            <Text style={{ fontSize: 12, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 2, fontFamily: 'Lato_700Bold' }}>Statistics & Records</Text>
            <View style={{ height: 2, backgroundColor: '#F8FAFC', width: 32, marginTop: 6 }} />
        </View>
        
        <DrawerItem
          icon={BarChart3}
          label="สถิติ"
          active={activeRouteName === 'Statistics'}
          onPress={() => props.navigation.navigate('MainTabs', { screen: 'Statistics' })}
        />
        <DrawerItem icon={History} label="ประวัติการทำงาน" active={activeRouteName === 'HistoryStack'} onPress={() => props.navigation.navigate('MainTabs', { screen: 'HistoryStack' })} />
        <DrawerItem icon={Bell} label="การแจ้งเตือน" active={activeRouteName === 'Notifications'} onPress={() => props.navigation.getParent?.()?.navigate?.('Notifications')} />

        <View style={{ paddingHorizontal: 24, marginTop: 28, marginBottom: 12 }}>
            <Text style={{ fontSize: 12, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 2, fontFamily: 'Lato_700Bold' }}>Settings & Support</Text>
            <View style={{ height: 2, backgroundColor: '#F8FAFC', width: 32, marginTop: 6 }} />
        </View>
        
        <DrawerItem icon={SettingsIcon} label="โปรไฟล์และการตั้งค่า" active={activeRouteName === 'SettingsStack'} onPress={() => props.navigation.navigate('MainTabs', { screen: 'SettingsStack', params: { tab: 'main' } })} />
        <DrawerItem icon={FileCheck} label="เกณฑ์การประเมิน" onPress={() => props.navigation.navigate('MainTabs', { screen: 'SettingsStack', params: { tab: 'guidelines' } })} />
      </DrawerContentScrollView>

      <View style={{ padding: 24, borderTopWidth: 1, borderTopColor: Colors.stone100 }}>
        <Text
          style={{ textAlign: 'center', textTransform: 'uppercase', letterSpacing: 2, fontFamily: Typography.en.body, fontSize: 10, color: '#A8A29E' }}
        >
          Version 2.0.4 - BRICC Mobile
        </Text>
      </View>
    </View>
  );
}

const DrawerItem = ({ icon: Icon, label, onPress, active }: any) => (
  <TouchableOpacity
    onPress={onPress}
    style={[
      { flexDirection: 'row', alignItems: 'center', gap: 16, marginHorizontal: 16, marginVertical: 6, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 16 },
      active ? { backgroundColor: Colors.primarySoft, borderWidth: 1, borderColor: Colors.primaryBorder } : undefined
    ]}
    activeOpacity={0.7}
  >
    <Icon size={22} color={active ? Colors.accent : Colors.stone500} strokeWidth={active ? 2.5 : 2} />
    <Text
      style={{
        flex: 1,
        fontFamily: active ? Typography.thai.bold : Typography.thai.medium,
        fontSize: 14,
        color: active ? Colors.ink : Colors.stone500,
      }}
    >
      {label}
    </Text>
    {active && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.accent }} />}
  </TouchableOpacity>
);

// Global font configuration so all Text and TextInput components default to Sarabun
try {
  if ((Text as any).defaultProps == null) {
    (Text as any).defaultProps = {};
  }
  (Text as any).defaultProps.style = [{ fontFamily: 'Sarabun_400Regular' }, (Text as any).defaultProps.style];

  if ((TextInput as any).defaultProps == null) {
    (TextInput as any).defaultProps = {};
  }
  (TextInput as any).defaultProps.style = [{ fontFamily: 'Sarabun_400Regular' }, (TextInput as any).defaultProps.style];
} catch (e) {
  // Ignore fallback errors
}

function MainTabs() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Platform.OS === 'android' ? Math.max(insets.bottom, 12) : Math.max(insets.bottom, 20);
  const tabHeight = 60 + bottomPadding;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.paper,
          height: tabHeight,
          borderTopWidth: 1,
          borderTopColor: Colors.stone100,
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          paddingBottom: bottomPadding,
          paddingTop: 8,
          elevation: 12,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
        },
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: Colors.stone500,
        tabBarLabelStyle: { fontFamily: Typography.thai.medium, fontSize: 12, marginTop: 2, letterSpacing: 0 },
      }}
    >
      <Tab.Screen 
        name="Hub" 
        component={HubScreen} 
        options={{ 
          title: 'หน้าหลัก',
          tabBarIcon: ({ color, size }) => <Home size={20} color={color} />
        }} 
      />

      <Tab.Screen 
        name="Statistics"
        component={StatisticsScreen}
        options={{
          title: 'สถิติ',
          tabBarIcon: ({ color, size }) => <BarChart3 size={20} color={color} />
        }}
      />

      <Tab.Screen 
        name="HistoryStack" 
        component={HistoryScreen} 
        options={{ 
          title: 'ประวัติ',
          tabBarIcon: ({ color, size }) => <History size={20} color={color} />
        }} 
      />
      <Tab.Screen 
        name="SettingsStack" 
        component={SettingsScreen} 
        options={{ 
          title: 'ตั้งค่า',
          tabBarIcon: ({ color, size }) => <SettingsIcon size={20} color={color} />
        }} 
      />
    </Tab.Navigator>
  );
}

function MainDrawer() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        drawerStyle: { width: 320, backgroundColor: Colors.paper },
      }}
    >
      <Drawer.Screen name="MainTabs" component={MainTabs} />
    </Drawer.Navigator>
  );
}

export default function App() {
  let [fontsLoaded] = useFonts({
    Sarabun_400Regular,
    Sarabun_500Medium,
    Sarabun_600SemiBold,
    Sarabun_700Bold,
    Lato_400Regular,
    Lato_700Bold,
    Lato_900Black,
  });

  React.useEffect(() => {
    if (fontsLoaded) {
      if ((Text as any).defaultProps == null) {
        (Text as any).defaultProps = {};
      }
      (Text as any).defaultProps.style = { fontFamily: 'Sarabun_400Regular' };

      if ((TextInput as any).defaultProps == null) {
        (TextInput as any).defaultProps = {};
      }
      (TextInput as any).defaultProps.style = { fontFamily: 'Sarabun_400Regular' };
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.paper }}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NotificationProvider>
          <NavigationContainer theme={theme}>
            <RootNavigator />
          </NavigationContainer>
        </NotificationProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const { session, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.paper }}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!session ? (
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : (
        <>
          <Stack.Screen name="MainDrawer" component={MainDrawer} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="Phase1Assignments" component={Phase1AssignmentsScreen} />
          <Stack.Screen name="Phase2Assignments" component={Phase2AssignmentsScreen} />
          <Stack.Screen name="ReviewPhase1" component={EvaluationPhase1Screen} />
          <Stack.Screen name="EvaluationFormPhase1" component={EvaluationFormPhase1Screen} />
          <Stack.Screen name="ReviewPhase2" component={ReviewPhase2Screen} />
          <Stack.Screen name="Success" component={SuccessScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
