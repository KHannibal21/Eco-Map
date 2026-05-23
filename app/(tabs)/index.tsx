// app/(tabs)/index.tsx

import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getPollutionHistory } from '@/utils/storage';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

// Функция для определения времени суток (приветствие)
const getGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Қайырлы таң!';
  if (hour < 18) return 'Қайырлы күн!';
  return 'Қайырлы кеш!';
};

export default function WelcomeScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [reportCount, setReportCount] = useState(0);

  // Загрузка статистики
  useFocusEffect(
    useCallback(() => {
      const loadStats = async () => {
        try {
          const history = await getPollutionHistory();
          setReportCount(history.length);
        } catch (error) {
          console.error(error);
        } finally {
          setLoading(false);
        }
      };
      loadStats();
    }, [])
  );

  const greeting = getGreeting();

  // Данные для быстрых действий
  const actions = [
    {
      id: 'map',
      title: 'Карта',
      icon: 'map.fill' as const,
      description: 'Ластану орындарын көру',
      color: '#4CAF50',
      route: '/(tabs)/map',
    },
    {
      id: 'input',
      title: 'Енгізу',
      icon: 'pencil' as const,
      description: 'Жаңа ластану туралы хабарлау',
      color: '#2196F3',
      route: '/(tabs)/input',
    },
    {
      id: 'history',
      title: 'Тарих',
      icon: 'clock.fill' as const,
      description: 'Барлық жазбалар',
      color: '#FF9800',
      route: '/(tabs)/history',
    },
    {
      id: 'info',
      title: 'Ақпарат',
      icon: 'info.circle' as const,
      description: 'Пайдалы кеңестер',
      color: '#9C27B0',
      route: '/(tabs)/info',
    },
  ];

  // Экологические советы (краткие)
  const ecoTips = [
    '♻️ Қалдықтарды сұрыптаңыз',
    '💧 Суды үнемдеңіз',
    '🌱 Ағаш отырғызыңыз',
    '🚲 Көлік орнына велосипед пайдаланыңыз',
  ];

  if (loading) {
    return (
      <SafeAreaView style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.text }]}>Жүктелуде...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Приветствие и статистика */}
        <View style={styles.header}>
          <Text style={[styles.greeting, { color: colors.text }]}>{greeting}</Text>
          <Text style={[styles.subGreeting, { color: colors.icon }]}>
            Eco-Map қосымшасына қош келдіңіз!
          </Text>
          <View style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <IconSymbol name="clock.fill" size={28} color={colors.primary} />
            <View style={styles.statsTextContainer}>
              <Text style={[styles.statsNumber, { color: colors.text }]}>{reportCount}</Text>
              <Text style={[styles.statsLabel, { color: colors.icon }]}>
                ластану туралы есеп
              </Text>
            </View>
          </View>
        </View>

        {/* Быстрые действия */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Негізгі бөлімдер</Text>
        <View style={styles.actionsGrid}>
          {actions.map((action) => (
            <TouchableOpacity
              key={action.id}
              style={[styles.actionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push(action.route as any)}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: action.color + '20' }]}>
                <IconSymbol name={action.icon} size={28} color={action.color} />
              </View>
              <Text style={[styles.actionTitle, { color: colors.text }]}>{action.title}</Text>
              <Text style={[styles.actionDescription, { color: colors.icon }]}>
                {action.description}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Экологические советы */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Экологиялық кеңестер</Text>
        <View style={[styles.tipsContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {ecoTips.map((tip, index) => (
            <View key={index} style={styles.tipItem}>
              <IconSymbol name="leaf" size={20} color={colors.primary} />
              <Text style={[styles.tipText, { color: colors.text }]}>{tip}</Text>
            </View>
          ))}
        </View>

        {/* Кнопка подробнее */}
        <TouchableOpacity
          style={[styles.moreButton, { backgroundColor: colors.primary }]}
          onPress={() => router.push('/(tabs)/info')}
        >
          <Text style={styles.moreButtonText}>Толығырақ ақпарат</Text>
          <IconSymbol name="chevron.right" size={20} color="white" />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  header: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subGreeting: {
    fontSize: 16,
    marginBottom: 16,
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 8,
  },
  statsTextContainer: {
    marginLeft: 12,
  },
  statsNumber: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  statsLabel: {
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
    marginTop: 8,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  actionCard: {
    width: '48%',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
    alignItems: 'center',
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  actionDescription: {
    fontSize: 12,
    textAlign: 'center',
  },
  tipsContainer: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tipText: {
    fontSize: 15,
    marginLeft: 10,
    flex: 1,
  },
  moreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 16,
  },
  moreButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
});