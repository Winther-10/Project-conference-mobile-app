import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, Platform, RefreshControl, useWindowDimensions, Alert, Modal } from 'react-native';
import { ChevronLeft, Zap, RefreshCw, Bell, CheckCircle2, Clock, MailOpen, Trash2, AlertTriangle } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../components/AppHeader';
import { T } from '../components/Typography';
import { useNotifications } from '../hooks/useNotifications';
import { Notification } from '../services/notificationService';

type NotifCategory = 'all' | 'unread' | 'urgent';

export default function NotificationsScreen() {
  const navigation = useNavigation<any>();
  const [activeTab, setActiveTab] = useState<NotifCategory>('all');
  const { height: windowHeight } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';

  const {
    notifications,
    unreadCount,
    loading,
    refreshing,
    refresh,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications
  } = useNotifications();

  const filteredNotifications = notifications.filter(n => {
    if (activeTab === 'unread') return !n.is_read;
    if (activeTab === 'urgent') return n.is_urgent;
    return true;
  }).sort((a, b) => {
    if (a.is_read === b.is_read) {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    return a.is_read ? 1 : -1;
  });

  const [confirmModal, setConfirmModal] = useState<{
    visible: boolean;
    type: 'single' | 'all';
    notifId?: string;
  }>({
    visible: false,
    type: 'single',
  });

  const handleDeleteNotification = (notifId: string) => {
    setConfirmModal({
      visible: true,
      type: 'single',
      notifId,
    });
  };

  const handleDeleteAll = () => {
    setConfirmModal({
      visible: true,
      type: 'all',
    });
  };

  const handleCardPress = async (notif: Notification) => {
    // Mark as read immediately
    if (!notif.is_read) {
      await markAsRead(notif.id);
    }

    // Deep link navigation if route exists
    if (notif.link) {
      // If we have associated paper data, we can pass it as route params
      const params = notif.paper_id ? {
        paperId: notif.paper_id,
        assignmentId: notif.paper_id,
        title: notif.paper_title || undefined,
        paperTitle: notif.paper_title || undefined,
      } : undefined;

      navigation.navigate(notif.link, params);
    }
  };

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={isWeb ? { height: windowHeight, backgroundColor: '#F8FAFC' } : { flex: 1, backgroundColor: '#F8FAFC' }} edges={['top']}>
        <AppHeader
          title="การแจ้งเตือน"
          subtitle="NOTIFICATIONS"
          leftAction={{
            icon: ChevronLeft,
            onPress: () => navigation.goBack(),
            accessibilityLabel: 'Go back',
          }}
        />
        {/* Skeleton Tabs */}
        <View style={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: 8, flexDirection: 'row', alignItems: 'center' }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4, paddingRight: 12 }} style={{ flex: 1 }}>
            <TabPill label="ทั้งหมด (All)" active={activeTab === 'all'} onPress={() => { }} />
            <TabPill label="ยังไม่อ่าน" active={activeTab === 'unread'} onPress={() => { }} />
            <TabPill label="งานด่วน" active={activeTab === 'urgent'} onPress={() => { }} />
          </ScrollView>
        </View>
        {/* Skeleton Cards */}
        <View style={{ flex: 1 }}>
          <ScrollView className="flex-1 px-6 pt-2" showsVerticalScrollIndicator={isWeb} style={{ flex: 1 }}>
            {[1, 2, 3, 4].map((i) => (
              <View key={i} className="bg-white rounded-[24px] mb-4 p-5 flex-row gap-4 border border-slate-100 opacity-60">
                <View className="w-12 h-12 bg-slate-100 rounded-2xl" />
                <View className="flex-1 gap-2 justify-center">
                  <View className="h-4 bg-slate-100 w-1/3 rounded" />
                  <View className="h-3 bg-slate-100 w-3/4 rounded" />
                  <View className="h-2 bg-slate-100 w-1/4 rounded" />
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={isWeb ? { height: windowHeight, backgroundColor: '#F8FAFC' } : { flex: 1, backgroundColor: '#F8FAFC' }} edges={['top']}>
      <AppHeader
        title="การแจ้งเตือน"
        subtitle="NOTIFICATIONS"
        leftAction={{
          icon: ChevronLeft,
          onPress: () => navigation.goBack(),
          accessibilityLabel: 'Go back',
        }}
        rightAction={{
          label: 'อ่านทั้งหมด',
          onPress: markAllAsRead,
          accessibilityLabel: 'Mark all as read',
          icon: undefined
        } as any}
      />

      {/* Tabs / Filters */}
      <View style={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4, paddingRight: 12 }}
          style={{ flex: 1 }}
        >
          <TabPill
            label="ทั้งหมด (All)"
            active={activeTab === 'all'}
            onPress={() => setActiveTab('all')}
          />
          <TabPill
            label={`ยังไม่อ่าน (${unreadCount})`}
            active={activeTab === 'unread'}
            onPress={() => setActiveTab('unread')}
            dot={unreadCount > 0}
            color="#5A9E3A"
          />
          <TabPill
            label="งานด่วน"
            active={activeTab === 'urgent'}
            onPress={() => setActiveTab('urgent')}
            color="#F43F5E"
          />
        </ScrollView>
        {filteredNotifications.length > 0 && (
          <TouchableOpacity
            onPress={handleDeleteAll}
            style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: '#FFF1F2', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FFE4E6', marginLeft: 8 }}
          >
            <Trash2 size={18} color="#EF4444" />
          </TouchableOpacity>
        )}
      </View>

      <View style={{ flex: 1 }}>
        <ScrollView
          className="flex-1 px-6"
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 140 }}
          showsVerticalScrollIndicator={isWeb}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor="#5A9E3A"
              colors={['#5A9E3A']}
            />
          }
          style={{ flex: 1 }}
        >
          {filteredNotifications.length > 0 ? (
            <View className="space-y-4">
              {filteredNotifications.map((notif, index) => (
                <NotificationCard
                  key={notif.id}
                  notif={notif}
                  index={index}
                  onPress={() => handleCardPress(notif)}
                  onDelete={() => handleDeleteNotification(notif.id)}
                />
              ))}
            </View>
          ) : (
            <View className="flex-1 items-center justify-center mt-32">
              <View className="w-20 h-20 rounded-[32px] bg-white border border-slate-100 items-center justify-center shadow-sm">
                <Bell size={32} color="#CBD5E1" strokeWidth={1.5} />
              </View>
              <T.Title className="mt-8 text-slate-400 text-sm tracking-widest uppercase">ไม่มีข้อมูลการแจ้งเตือน</T.Title>
            </View>
          )}
        </ScrollView>
      </View>

      {/* Custom Confirmation Popup Modal */}
      <Modal
        visible={confirmModal.visible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setConfirmModal(prev => ({ ...prev, visible: false }))}
      >
        <View className="flex-1 justify-center items-center bg-slate-900/50 px-6">
          <View>
            <View
              style={{
                backgroundColor: 'white',
                borderRadius: 32,
                padding: 24,
                width: 340,
                maxWidth: '100%',
                alignItems: 'center',
                borderWidth: 1,
                borderColor: '#F1F5F9',
                ...Platform.select({
                  ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 10 },
                    shadowOpacity: 0.1,
                    shadowRadius: 20,
                  },
                  android: {
                    elevation: 10,
                  },
                  web: {
                    boxShadow: '0px 10px 25px -5px rgba(0, 0, 0, 0.1), 0px 8px 10px -6px rgba(0, 0, 0, 0.1)'
                  } as any
                })
              }}
            >
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: '#FEE2E2',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: 16
                }}
              >
                <Trash2 size={26} color="#EF4444" />
              </View>

              <T.Title
                style={{
                  fontSize: 18,
                  fontFamily: 'Sarabun_700Bold',
                  color: '#1E293B',
                  textAlign: 'center',
                  marginBottom: 8
                }}
              >
                {confirmModal.type === 'all' ? 'ล้างการแจ้งเตือนทั้งหมด?' : 'ลบการแจ้งเตือนนี้?'}
              </T.Title>

              <T.Body
                style={{
                  fontSize: 14,
                  fontFamily: 'Sarabun_400Regular',
                  color: '#64748B',
                  textAlign: 'center',
                  lineHeight: 22,
                  marginBottom: 24
                }}
              >
                {confirmModal.type === 'all'
                  ? 'คุณต้องการลบข้อความแจ้งเตือนทั้งหมดใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้'
                  : 'คุณแน่ใจหรือไม่ว่าต้องการลบรายการแจ้งเตือนนี้ออก?'}
              </T.Body>

              <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
                <TouchableOpacity
                  onPress={() => setConfirmModal(prev => ({ ...prev, visible: false }))}
                  style={{
                    flex: 1,
                    paddingVertical: 13,
                    borderRadius: 16,
                    backgroundColor: '#F1F5F9',
                    alignItems: 'center'
                  }}
                  activeOpacity={0.7}
                >
                  <T.Label style={{ color: '#64748B', fontFamily: 'Sarabun_700Bold', fontSize: 14 }}>
                    ยกเลิก
                  </T.Label>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={async () => {
                    const { type, notifId } = confirmModal;
                    setConfirmModal(prev => ({ ...prev, visible: false }));
                    if (type === 'all') {
                      await deleteAllNotifications();
                    } else if (notifId) {
                      await deleteNotification(notifId);
                    }
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: 13,
                    borderRadius: 16,
                    backgroundColor: '#EF4444',
                    alignItems: 'center'
                  }}
                  activeOpacity={0.7}
                >
                  <T.Label style={{ color: '#FFFFFF', fontFamily: 'Sarabun_700Bold', fontSize: 14 }}>
                    ลบข้อมูล
                  </T.Label>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function TabPill({ label, active, onPress, dot, color }: any) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={{
        marginRight: 14,
        paddingHorizontal: 20,
        paddingVertical: 10,
        minHeight: 44,
        borderRadius: 24,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? '#1E293B' : '#FFFFFF',
        borderWidth: 1,
        borderColor: active ? '#1E293B' : '#E2E8F0',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: active ? 0.2 : 0.06,
        shadowRadius: 4,
        elevation: active ? 3 : 1,
      }}
    >
      {dot && (
        <View
          style={{
            width: 7,
            height: 7,
            borderRadius: 3.5,
            marginRight: 8,
            backgroundColor: active ? '#FFFFFF' : color || '#1E293B'
          }}
        />
      )}
      <T.Label
        style={{
          fontSize: 13,
          lineHeight: 18,
          fontWeight: active ? '700' : '600',
          color: active ? '#FFFFFF' : '#475569',
          textAlign: 'center',
          fontFamily: active ? 'Sarabun_700Bold' : 'Sarabun_600SemiBold',
        }}
      >
        {label}
      </T.Label>
    </TouchableOpacity>
  );
}

const getNotifConfig = (notif: Notification) => {
  if (notif.notification_subtype === 'deadline_overdue') {
    return {
      icon: AlertTriangle,
      color: '#EA580C', // Orange-600
      bg: '#FFF7ED'     // Orange-50
    };
  }

  if (notif.is_urgent) {
    return {
      icon: Zap,
      color: '#F43F5E', // Rose Red
      bg: '#FFF1F2'
    };
  }

  switch (notif.type) {
    case 'assignment':
      return {
        icon: Bell,
        color: '#5A9E3A', // Green Theme
        bg: '#F4FBEF'
      };
    case 'revision':
      return {
        icon: RefreshCw,
        color: '#3B82F6', // Blue
        bg: '#EFF6FF'
      };
    case 'success':
      return {
        icon: CheckCircle2,
        color: '#10B981', // Emerald Green
        bg: '#ECFDF5'
      };
    case 'announcement':
      return {
        icon: MailOpen,
        color: '#F59E0B', // Amber/Yellow
        bg: '#FEF3C7'
      };
    default:
      return {
        icon: Bell,
        color: '#64748B', // Slate Gray
        bg: '#F8FAFC'
      };
  }
};

const formatRelativeTime = (dateString: string) => {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'เมื่อครู่นี้';
    if (diffMins < 60) return `${diffMins} นาทีที่แล้ว`;
    if (diffHours < 24) return `${diffHours} ชม. ที่แล้ว`;
    if (diffDays === 1) return 'เมื่อวานนี้';
    if (diffDays < 7) return `${diffDays} วันที่แล้ว`;

    return date.toLocaleDateString('th-TH', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return '';
  }
};

function NotificationCard({ notif, index, onPress, onDelete }: { notif: Notification; index: number; onPress: () => void; onDelete: () => void }) {
  const { icon: Icon, color, bg } = getNotifConfig(notif);
  const isWeb = Platform.OS === 'web';

  // Define colors based on read status
  const activeBorderColor = notif.is_read ? '#E2E8F0' : color;
  const activeBg = notif.is_read ? '#F8FAFC' : bg;
  const activeIconColor = notif.is_read ? '#94A3B8' : color;

  const cardContent = (
    <View className="flex-row">
      {/* Colored Left Border */}
      <View style={{ width: 8, backgroundColor: activeBorderColor }} />

      <View className="flex-1 p-5 flex-row gap-3.5 relative">
        {/* Unread Indicator Dot */}
        {!notif.is_read && (
          <View className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-rose-500 border-2 border-white shadow-sm" />
        )}

        {/* Icon Box */}
        <View
          className="w-11 h-11 rounded-2xl items-center justify-center shrink-0"
          style={{ backgroundColor: activeBg }}
        >
          <Icon size={20} color={activeIconColor} strokeWidth={2.5} />
        </View>

        {/* Content */}
        <View className="flex-1 min-w-0 pr-8">
          <T.Title className={`text-[14px] leading-snug mb-1 ${notif.is_read ? 'text-slate-500 font-medium' : 'text-slate-800 font-bold'}`} style={{ fontFamily: 'Sarabun_700Bold' }}>
            {notif.title}
          </T.Title>

          {/* ชื่อบทความ (แสดงเฉพาะเมื่อมีข้อมูล) */}
          {notif.paper_title ? (
            <T.Body
              className={`text-[12px] font-semibold mb-1 ${notif.is_read ? 'text-slate-400' : 'text-slate-600'}`}
              numberOfLines={2}
              style={{ fontFamily: 'Sarabun_600SemiBold' }}
            >
            {notif.paper_title}
            </T.Body>
          ) : null}

          <T.Body className="text-[12px] text-slate-500 leading-relaxed mb-3" numberOfLines={2} style={{ fontFamily: 'Sarabun_400Regular' }}>
            {notif.message}
          </T.Body>

          <View className="flex-row items-center gap-1.5">
            <Clock size={11} color="#94A3B8" />
            <T.Label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider" style={{ fontFamily: 'Sarabun_700Bold' }}>
              {formatRelativeTime(notif.created_at)}
            </T.Label>
          </View>
        </View>
      </View>
    </View>
  );

  const deleteButton = (
    <TouchableOpacity
      onPress={onDelete}
      className="absolute right-4 bottom-4 p-2 rounded-full bg-slate-50 border border-slate-100"
      activeOpacity={0.7}
    >
      <Trash2 size={15} color="#EF4444" />
    </TouchableOpacity>
  );

  return (
    <View className="bg-white rounded-[24px] overflow-hidden mb-4 border border-slate-50 shadow-sm shadow-slate-200 relative">
      <TouchableOpacity onPress={onPress} activeOpacity={0.9}>
        {cardContent}
      </TouchableOpacity>
      {deleteButton}
    </View>
  );
}
