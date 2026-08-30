import React, { useState, useMemo } from 'react';
import { View, TouchableOpacity, Modal, TextInput, FlatList, Platform, StyleSheet } from 'react-native';
import { ChevronDown, Search, X, Check, Plus } from 'lucide-react-native';
import { T } from './Typography';

interface SearchableSelectProps {
  label: string;
  value: string;
  options: string[];
  placeholder?: string;
  onSelect: (val: string) => void;
  disabled?: boolean;
  allowCustom?: boolean;
}

export function SearchableSelect({
  label,
  value,
  options,
  placeholder = 'เลือกรายการ',
  onSelect,
  disabled = false,
  allowCustom = true,
}: SearchableSelectProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    const query = searchQuery.toLowerCase().trim();
    return options.filter((item) => item.toLowerCase().includes(query));
  }, [options, searchQuery]);

  const hasExactMatch = options.some(
    (item) => item.toLowerCase().trim() === searchQuery.toLowerCase().trim()
  );

  const handleSelect = (item: string) => {
    onSelect(item);
    setModalVisible(false);
    setSearchQuery('');
  };

  return (
    <View className="mb-5">
      <T.Label className="text-slate-400 font-bold mb-2 ml-1 text-[12px] uppercase tracking-wider" style={{ fontFamily: 'Sarabun_700Bold' }}>
        {label}
      </T.Label>

      <TouchableOpacity
        onPress={() => !disabled && setModalVisible(true)}
        activeOpacity={disabled ? 1 : 0.7}
        className={`rounded-2xl px-5 py-3 border flex-row items-center justify-between ${
          disabled ? 'bg-slate-50 border-slate-100' : 'bg-white border-slate-200'
        }`}
      >
        <T.Body
          className={`text-sm ${value ? 'text-slate-800' : 'text-slate-400'}`}
          style={{ fontFamily: value ? 'Sarabun_600SemiBold' : 'Sarabun_400Regular' }}
          numberOfLines={1}
        >
          {value || placeholder}
        </T.Body>
        <ChevronDown size={18} color={disabled ? '#CBD5E1' : '#64748B'} />
      </TouchableOpacity>

      {/* Selector Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setModalVisible(false);
          setSearchQuery('');
        }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            justifyContent: 'flex-end',
            alignItems: 'center',
          }}
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => {
              setModalVisible(false);
              setSearchQuery('');
            }}
          />

          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderTopLeftRadius: 36,
              borderTopRightRadius: 36,
              width: '100%',
              maxWidth: 540,
              maxHeight: '85%',
              paddingTop: 24,
              paddingBottom: Platform.OS === 'ios' ? 36 : 24,
              paddingHorizontal: 20,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: -10 },
              shadowOpacity: 0.15,
              shadowRadius: 20,
              elevation: 20,
            }}
          >
            {/* Modal Header */}
            <View className="flex-row items-center justify-between pb-3 mb-3 border-b border-slate-100 px-1">
              <T.Headline className="text-lg text-slate-800" style={{ fontFamily: 'Sarabun_700Bold' }}>{label}</T.Headline>
              <TouchableOpacity
                onPress={() => {
                  setModalVisible(false);
                  setSearchQuery('');
                }}
                className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center"
              >
                <X size={16} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Search Box */}
            <View className="flex-row items-center bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2 mb-4">
              <Search size={16} color="#94A3B8" className="mr-2" />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="ค้นหา / พิมพ์ข้อความ..."
                placeholderTextColor="#94A3B8"
                autoFocus={Platform.OS !== 'web'}
                className="flex-1 text-sm text-slate-800"
                style={
                  {
                    fontFamily: 'Sarabun_400Regular',
                    color: '#1E293B',
                    outlineStyle: 'none',
                    padding: 0,
                  } as any
                }
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <X size={14} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>

            {/* Options List */}
            <FlatList
              data={filteredOptions}
              keyExtractor={(item, index) => `${item}-${index}`}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 16 }}
              ListHeaderComponent={
                allowCustom && searchQuery.trim() && !hasExactMatch ? (
                  <TouchableOpacity
                    onPress={() => handleSelect(searchQuery.trim())}
                    activeOpacity={0.7}
                    className="flex-row items-center gap-3 p-4 rounded-2xl bg-green-50 border border-green-200 mb-2"
                  >
                    <View className="w-8 h-8 rounded-full bg-green-100 items-center justify-center">
                      <Plus size={16} color="#16A34A" />
                    </View>
                    <View className="flex-1">
                      <T.Label className="text-xs text-green-700 font-bold" style={{ fontFamily: 'Sarabun_700Bold' }}>ใช้ข้อความที่พิมพ์:</T.Label>
                      <T.Headline className="text-sm text-green-900" style={{ fontFamily: 'Sarabun_700Bold' }}>"{searchQuery.trim()}"</T.Headline>
                    </View>
                  </TouchableOpacity>
                ) : null
              }
              renderItem={({ item }) => {
                const isSelected = item === value;
                return (
                  <TouchableOpacity
                    onPress={() => handleSelect(item)}
                    activeOpacity={0.65}
                    className={`flex-row items-center justify-between p-4 rounded-2xl mb-1.5 transition-colors ${
                      isSelected ? 'bg-green-50/80 border border-green-200' : 'bg-white border border-transparent'
                    }`}
                  >
                    <T.Body
                      className={`text-sm flex-1 pr-3 ${
                        isSelected ? 'text-green-700 font-bold' : 'text-slate-700'
                      }`}
                      style={{ fontFamily: isSelected ? 'Sarabun_700Bold' : 'Sarabun_400Regular' }}
                    >
                      {item}
                    </T.Body>
                    {isSelected && (
                      <View className="w-6 h-6 rounded-full bg-green-500 items-center justify-center">
                        <Check size={14} color="white" strokeWidth={3} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                allowCustom && searchQuery.trim() ? null : (
                  <View className="py-12 items-center justify-center">
                    <T.Body className="text-slate-400 text-sm" style={{ fontFamily: 'Sarabun_400Regular' }}>ไม่พบข้อมูลที่ค้นหา</T.Body>
                  </View>
                )
              }
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
