import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { setMapFocus } from '@/utils/mapFocus';
import {
  clearPollutionHistory,
  deletePollutionItem,
  getPollutionHistory,
  PollutionData,
} from '@/utils/storage';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function HistoryScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [history, setHistory] = useState<PollutionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<PollutionData | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const data = await getPollutionHistory();
      setHistory(data);
    } catch (error) {
      console.error(error);
      Alert.alert('Қате', 'Тарихты жүктеу мүмкін болмады');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  const handleDelete = (id: string) => {
    Alert.alert(
      'Жою',
      'Бұл жазбаны жойғыңыз келе ме?',
      [
        { text: 'Болдырмау', style: 'cancel' },
        {
          text: 'Жою',
          style: 'destructive',
          onPress: async () => {
            try {
              await deletePollutionItem(id);
              await loadHistory();
              Alert.alert('Сәтті', 'Жазба жойылды');
            } catch (error) {
              Alert.alert('Қате', 'Жою кезінде қате кетті');
            }
          },
        },
      ],
    );
  };

  const handleClearAll = () => {
    if (history.length === 0) {
      Alert.alert('Ескерту', 'Тарих бос');
      return;
    }
    Alert.alert(
      'Барлығын жою',
      'Барлық жазбалар жойылады. Жалғастыру керек пе?',
      [
        { text: 'Болдырмау', style: 'cancel' },
        {
          text: 'Жою',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearPollutionHistory();
              await loadHistory();
              Alert.alert('Сәтті', 'Барлық жазбалар жойылды');
            } catch (error) {
              Alert.alert('Қате', 'Жою кезінде қате кетті');
            }
          },
        },
      ],
    );
  };

  const showDetails = (item: PollutionData) => {
    setSelectedItem(item);
    setModalVisible(true);
  };

  const navigateToMap = (item: PollutionData) => {
    setMapFocus({
      latitude: item.latitude,
      longitude: item.longitude,
      address: item.address,
    });
    router.push('/(tabs)/map');
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleString('kk-KZ', {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getLevelColor = (level: PollutionData['level']) => {
    switch (level) {
      case 'high': return '#FF5252';
      case 'medium': return '#FFC107';
      case 'low': return '#4CAF50';
      default: return colors.text;
    }
  };

  const getLevelText = (level: PollutionData['level']) => {
    switch (level) {
      case 'high': return 'Жоғары';
      case 'medium': return 'Орташа';
      case 'low': return 'Төмен';
      default: return '';
    }
  };

  const getPollutionTypeText = (type: string) => {
    const types: Record<string, string> = {
      solid_waste: 'Қатты қалдықтар',
      air: 'Ауа ластануы',
      water: 'Су ластануы',
      soil: 'Топырақ ластануы',
      noise: 'Шу ластануы',
    };
    return types[type] || type;
  };

  const renderItem = ({ item }: { item: PollutionData }) => (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={() => showDetails(item)}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={styles.levelBadge}>
          <View style={[styles.levelDot, { backgroundColor: getLevelColor(item.level) }]} />
          <Text style={[styles.levelText, { color: getLevelColor(item.level) }]}>
            {getLevelText(item.level)}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => handleDelete(item.id)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <IconSymbol name="trash" size={20} color={colors.icon} />
        </TouchableOpacity>
      </View>

      <Text style={[styles.address, { color: colors.text }]} numberOfLines={2}>
        {item.address}
      </Text>

      <View style={styles.detailsRow}>
        <IconSymbol name="pencil" size={14} color={colors.icon} />
        <Text style={[styles.detailText, { color: colors.icon }]}>
          {getPollutionTypeText(item.pollutionType)}
        </Text>
      </View>

      <View style={styles.detailsRow}>
        <IconSymbol name="clock.fill" size={14} color={colors.icon} />
        <Text style={[styles.detailText, { color: colors.icon }]}>
          {formatDate(item.timestamp)}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.mapButton, { borderColor: colors.primary }]}
        onPress={() => navigateToMap(item)}
      >
        <IconSymbol name="map.fill" size={16} color={colors.primary} />
        <Text style={[styles.mapButtonText, { color: colors.primary }]}>Картадан көру</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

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
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>Тарих</Text>
        <TouchableOpacity onPress={handleClearAll}>
          <Text style={[styles.clearAll, { color: colors.primary }]}>Барлығын жою</Text>
        </TouchableOpacity>
      </View>

      {history.length === 0 ? (
        <View style={styles.emptyContainer}>
          <IconSymbol name="clock.fill" size={64} color={colors.icon} />
          <Text style={[styles.emptyText, { color: colors.text }]}>Тарих бос</Text>
          <Text style={[styles.emptySubtext, { color: colors.icon }]}>
            Енгізу бөлімінен жаңа жазба қосыңыз
          </Text>
          <TouchableOpacity
            style={[styles.emptyButton, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/(tabs)/input')}
          >
            <Text style={styles.emptyButtonText}>Жазба қосу</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 20 }]}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]} edges={['top', 'left', 'right', 'bottom']}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>Толық мәлімет</Text>
                  <TouchableOpacity onPress={() => setModalVisible(false)}>
                    <IconSymbol name="info.circle" size={24} color={colors.icon} />
                  </TouchableOpacity>
                </View>

                {selectedItem && (
                  <>
                    <Text style={[styles.modalAddress, { color: colors.text }]}>{selectedItem.address}</Text>
                    <Text style={[styles.modalCoordinates, { color: colors.icon }]}>
                      {selectedItem.latitude.toFixed(5)}, {selectedItem.longitude.toFixed(5)}
                    </Text>

                    <View style={styles.modalSection}>
                      <Text style={[styles.modalSectionTitle, { color: colors.text }]}>Сипаттама</Text>
                      <Text style={[styles.modalText, { color: colors.text }]}>{selectedItem.description}</Text>
                    </View>

                    <View style={styles.modalSection}>
                      <Text style={[styles.modalSectionTitle, { color: colors.text }]}>Ластану түрі</Text>
                      <Text style={[styles.modalText, { color: colors.text }]}>
                        {getPollutionTypeText(selectedItem.pollutionType)}
                      </Text>
                    </View>

                    <View style={styles.modalSection}>
                      <Text style={[styles.modalSectionTitle, { color: colors.text }]}>Деңгей</Text>
                      <Text style={[styles.modalLevel, { color: getLevelColor(selectedItem.level) }]}>
                        {getLevelText(selectedItem.level)}
                      </Text>
                    </View>

                    {selectedItem.aiAnalysis && (
                      <View style={styles.modalSection}>
                        <Text style={[styles.modalSectionTitle, { color: colors.text }]}>Жасанды интеллект нәтижесі</Text>
                        <Text style={[styles.modalText, { color: colors.text }]}>
                          {selectedItem.aiAnalysis.description}
                        </Text>
                        <Text style={[styles.recommendTitle, { color: colors.text, marginTop: 8 }]}>Ұсыныстар:</Text>
                        {selectedItem.aiAnalysis.recommendations.map((rec, idx) => (
                          <View key={idx} style={styles.recommendItem}>
                            <IconSymbol name="leaf" size={16} color={colors.primary} />
                            <Text style={[styles.recommendText, { color: colors.text }]}>{rec}</Text>
                          </View>
                        ))}
                      </View>
                    )}

                    <View style={styles.modalSection}>
                      <Text style={[styles.modalSectionTitle, { color: colors.text }]}>Уақыты</Text>
                      <Text style={[styles.modalText, { color: colors.text }]}>
                        {formatDate(selectedItem.timestamp)}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[styles.modalMapButton, { backgroundColor: colors.primary }]}
                      onPress={() => {
                        setModalVisible(false);
                        navigateToMap(selectedItem);
                      }}
                    >
                      <Text style={styles.modalMapButtonText}>Картадан көру</Text>
                    </TouchableOpacity>
                  </>
                )}
              </ScrollView>
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  clearAll: {
    fontSize: 16,
    fontWeight: '500',
  },
  listContent: {
    padding: 20,
  },
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  levelDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  levelText: {
    fontSize: 12,
    fontWeight: '600',
  },
  address: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 12,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailText: {
    fontSize: 12,
    marginLeft: 6,
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    marginTop: 12,
  },
  mapButtonText: {
    fontSize: 14,
    marginLeft: 6,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '500',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  emptyButton: {
    marginTop: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  emptyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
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
  modalContainer: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalAddress: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  modalCoordinates: {
    fontSize: 12,
    marginBottom: 20,
  },
  modalSection: {
    marginBottom: 16,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  modalText: {
    fontSize: 15,
    lineHeight: 22,
  },
  modalLevel: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalMapButton: {
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  modalMapButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  recommendTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  recommendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  recommendText: {
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
});