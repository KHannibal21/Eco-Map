// app/(tabs)/info.tsx

import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getPollutionHistory } from '@/utils/storage';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

// Ресурсы (реальные ссылки на экологические порталы Казахстана)
const resources = [
  {
    title: 'Қазақстанның экологиялық порталы',
    url: 'https://ecoportal.kz/',
    icon: 'earth' as const,
  },
  {
    title: '«Жасыл даму» бағдарламасы',
    url: 'https://greenbridge.kz/',
    icon: 'leaf' as const,
  },
  {
    title: 'Қоршаған ортаны қорғау комитеті',
    url: 'https://ecogeo.gov.kz/',
    icon: 'info.circle' as const,
  },
  {
    title: 'Экологиялық білім беру орталығы',
    url: 'https://ecoedu.kz/',
    icon: 'pencil' as const,
  },
];

// Экологические факты (реальные для Казахстана и Арала)
const ecoFacts = [
  {
    title: 'Арал теңізі',
    fact: 'Арал теңізі 1960-шы жылдары әлемдегі төртінші ірі көл болған. Қазір оның көлемі 90%-ға азайған.',
    icon: 'water',
  },
  {
    title: 'Қазақстандағы қалдықтар',
    fact: 'Қазақстанда жылына 5 миллион тоннаға жуық қатты тұрмыстық қалдық түзіледі. Оның тек 15%-ы қайта өңделеді.',
    icon: 'trash',
  },
  {
    title: 'Ауа ластануы',
    fact: 'Қазақстанның ірі қалаларында (Алматы, Қарағанды, Шымкент) ауа сапасы жиі шекті мөлшерден асады.',
    icon: 'air',
  },
  {
    title: 'Жасыл энергия',
    fact: 'Қазақстан 2050 жылға қарай жаңартылатын энергия көздерінің үлесін 50%-ға жеткізуді жоспарлап отыр.',
    icon: 'leaf',
  },
];

// Вопросы для FAQ (аккордеон)
const faqItems = [
  {
    question: 'Қосымша қалай жұмыс істейді?',
    answer: 'Сіз ластану орнын картадан таңдайсыз, сипаттама жазасыз. Жасанды интеллект жағдайды талдап, ұсыныстар береді. Барлық деректер тек сіздің құрылғыңызда сақталады.',
  },
  {
    question: 'Деректер қайда сақталады?',
    answer: 'Барлық енгізген мәліметтер сіздің телефоныңыздың ішкі жадысында (AsyncStorage) сақталады. Ешқандай серверге жіберілмейді.',
  },
  {
    question: 'Жасанды интеллект қалай талдайды?',
    answer: 'Біздің ЖИ (Gemini AI) сіздің сипаттамаңыз бен орныңызды талдап, ластану деңгейін анықтайды және экологиялық ұсыныстар береді.',
  },
  {
    question: 'Картадағы маркерлерді қалай қосуға болады?',
    answer: '«Енгізу» бөлімінде орынды таңдап, сипаттама мен түрін көрсетіңіз. Сақтағаннан кейін маркер картада пайда болады.',
  },
];

export default function InfoScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [reportCount, setReportCount] = useState(0);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [animatedHeights] = useState<{ [key: number]: Animated.Value }>({});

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

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const openLink = async (url: string) => {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert('Қате', 'Сілтемені ашу мүмкін болмады');
    }
  };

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
        {/* Заголовок */}
        <Text style={[styles.title, { color: colors.primary }]}>Eco-Map</Text>
        <Text style={[styles.subtitle, { color: colors.text }]}>Экологиялық ассистент</Text>

        {/* Описание приложения */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Қосымша туралы</Text>
          <Text style={[styles.cardText, { color: colors.text }]}>
            Eco-Map — ластану деңгейін анықтап, экологиялық жағдайды жақсартуға көмектесетін құрал.
            Сіз өз аймағыңыздағы ластану орындарын картаға түсіріп, жасанды интеллекттен кеңес ала аласыз.
            Барлық деректер тек сіздің құрылғыңызда сақталады.
          </Text>
        </View>

        {/* Статистика */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Статистика</Text>
          <View style={styles.statsRow}>
            <IconSymbol name="clock.fill" size={28} color={colors.primary} />
            <View style={styles.statsTextContainer}>
              <Text style={[styles.statsNumber, { color: colors.text }]}>{reportCount}</Text>
              <Text style={[styles.statsLabel, { color: colors.icon }]}>ластану туралы есеп</Text>
            </View>
          </View>
        </View>

        {/* Экологические факты */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Экологиялық фактілер</Text>
        {ecoFacts.map((fact, idx) => (
          <View key={idx} style={[styles.factCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.factHeader}>
              <IconSymbol name={fact.icon} size={24} color={colors.primary} />
              <Text style={[styles.factTitle, { color: colors.text }]}>{fact.title}</Text>
            </View>
            <Text style={[styles.factText, { color: colors.text }]}>{fact.fact}</Text>
          </View>
        ))}

        {/* Полезные советы */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Экологиялық кеңестер</Text>
        <View style={[styles.tipsContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.tipItem}>
            <IconSymbol name="trash" size={20} color={colors.primary} />
            <Text style={[styles.tipText, { color: colors.text }]}>
              Қалдықтарды сұрыптаңыз: пластик, шыны, қағаз бөлек контейнерлерге салыңыз.
            </Text>
          </View>
          <View style={styles.tipItem}>
            <IconSymbol name="water" size={20} color={colors.primary} />
            <Text style={[styles.tipText, { color: colors.text }]}>
              Суды үнемдеңіз: шүмектерді жауып, ақауларды жөндетіңіз.
            </Text>
          </View>
          <View style={styles.tipItem}>
            <IconSymbol name="leaf" size={20} color={colors.primary} />
            <Text style={[styles.tipText, { color: colors.text }]}>
              Ағаш отырғызыңыз, жасыл желекті көбейтіңіз.
            </Text>
          </View>
          <View style={styles.tipItem}>
            <IconSymbol name="air" size={20} color={colors.primary} />
            <Text style={[styles.tipText, { color: colors.text }]}>
              Жеке көлікті азайтып, қоғамдық көлік немесе велосипед пайдаланыңыз.
            </Text>
          </View>
        </View>

        {/* Полезные ресурсы */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Пайдалы ресурстар</Text>
        {resources.map((resource, idx) => (
          <TouchableOpacity
            key={idx}
            style={[styles.resourceCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => openLink(resource.url)}
          >
            <IconSymbol name={resource.icon} size={24} color={colors.primary} />
            <Text style={[styles.resourceText, { color: colors.text }]}>{resource.title}</Text>
            <IconSymbol name="chevron.right" size={20} color={colors.icon} />
          </TouchableOpacity>
        ))}

        {/* Часто задаваемые вопросы */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Жиі қойылатын сұрақтар</Text>
        {faqItems.map((item, idx) => (
          <View key={idx} style={[styles.faqItem, { borderColor: colors.border }]}>
            <TouchableOpacity
              style={styles.faqQuestion}
              onPress={() => toggleFaq(idx)}
              activeOpacity={0.7}
            >
              <Text style={[styles.faqQuestionText, { color: colors.text }]}>{item.question}</Text>
              <IconSymbol
                name={openFaqIndex === idx ? 'chevron.right' : 'chevron.right'}
                size={20}
                color={colors.icon}
                style={openFaqIndex === idx ? styles.faqIconRotated : styles.faqIcon}
              />
            </TouchableOpacity>
            {openFaqIndex === idx && (
              <Text style={[styles.faqAnswer, { color: colors.text }]}>{item.answer}</Text>
            )}
          </View>
        ))}

        {/* Версия приложения */}
        <Text style={[styles.version, { color: colors.icon }]}>Версия 1.0.0</Text>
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
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 24,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  cardText: {
    fontSize: 15,
    lineHeight: 22,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
    marginBottom: 12,
    marginTop: 8,
  },
  factCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  factHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  factTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  factText: {
    fontSize: 14,
    lineHeight: 20,
  },
  tipsContainer: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tipText: {
    fontSize: 14,
    marginLeft: 10,
    flex: 1,
  },
  resourceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
  },
  resourceText: {
    fontSize: 15,
    flex: 1,
    marginLeft: 12,
  },
  faqItem: {
    borderBottomWidth: 1,
    marginBottom: 12,
  },
  faqQuestion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  faqQuestionText: {
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
    paddingRight: 12,
  },
  faqIcon: {
    transform: [{ rotate: '0deg' }],
  },
  faqIconRotated: {
    transform: [{ rotate: '90deg' }],
  },
  faqAnswer: {
    fontSize: 14,
    lineHeight: 20,
    paddingBottom: 12,
  },
  version: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 20,
    marginBottom: 10,
  },
});