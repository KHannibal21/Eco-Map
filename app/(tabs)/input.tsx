import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { analyzePollution, PollutionAnalysis } from '@/services/gemini-api';
import { PollutionData, savePollutionData } from '@/utils/storage';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

const POLLUTION_TYPES = [
  { value: 'solid_waste', label: 'Қатты тұрмыстық қалдықтар' },
  { value: 'air', label: 'Ауа ластануы' },
  { value: 'water', label: 'Су ластануы' },
  { value: 'soil', label: 'Топырақ ластануы' },
  { value: 'noise', label: 'Шу ластануы' },
];

const POLLUTION_LEVELS = [
  { value: 'high', label: 'Жоғары', color: '#FF5252' },
  { value: 'medium', label: 'Орташа', color: '#FFC107' },
  { value: 'low', label: 'Төмен', color: '#4CAF50' },
];

export default function InputScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [selectedLocation, setSelectedLocation] = useState<{
    latitude: number;
    longitude: number;
    address: string;
  } | null>(null);
  const [description, setDescription] = useState('');
  const [pollutionType, setPollutionType] = useState(POLLUTION_TYPES[0].value);
  const [level, setLevel] = useState<PollutionData['level']>('medium');
  const [loading, setLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<PollutionAnalysis | null>(null);

  const [mapModalVisible, setMapModalVisible] = useState(false);
  const [tempLocation, setTempLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const mapRef = useRef<MapView>(null);

  // Получение текущего местоположения (для центрирования карты в модалке)
  const [currentLocation, setCurrentLocation] = useState<Region | null>(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({});
        setCurrentLocation({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      } else {
        setCurrentLocation({
          latitude: 46.8,
          longitude: 61.666,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
      }
    })();
  }, []);

  const openMapModal = async () => {
    setMapModalVisible(true);
    // Если уже есть текущее местоположение, центрируем карту
    if (currentLocation && mapRef.current) {
      setTimeout(() => {
        mapRef.current?.animateToRegion(currentLocation, 500);
      }, 100);
    }
    // Устанавливаем маркер на текущее местоположение (если есть)
    if (currentLocation) {
      setTempLocation({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
      });
    }
  };

  const getCurrentLocationForMap = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Рұқсат жоқ', 'Геолокацияға рұқсат берілмеді.');
        return;
      }
      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;
      setTempLocation({ latitude, longitude });
      if (mapRef.current) {
        mapRef.current.animateToRegion({
          latitude,
          longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }, 1000);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Қате', 'Орынды анықтау мүмкін болмады.');
    }
  };

  const handleMapPress = (event: any) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setTempLocation({ latitude, longitude });
  };

  const confirmLocation = async () => {
    if (!tempLocation) {
      Alert.alert('Қате', 'Орынды таңдаңыз');
      return;
    }

    setLoading(true);
    try {
      const address = await Location.reverseGeocodeAsync(tempLocation);
      const formattedAddress = address[0]
        ? `${address[0].street || ''} ${address[0].district || ''} ${address[0].city || ''}`.trim()
        : `${tempLocation.latitude.toFixed(4)}, ${tempLocation.longitude.toFixed(4)}`;

      setSelectedLocation({
        latitude: tempLocation.latitude,
        longitude: tempLocation.longitude,
        address: formattedAddress || 'Адрес анықталмады',
      });
      setMapModalVisible(false);
    } catch (error) {
      console.error(error);
      Alert.alert('Қате', 'Адресті анықтау мүмкін болмады');
    } finally {
      setLoading(false);
    }
  };

  const cancelLocation = () => {
    setTempLocation(null);
    setMapModalVisible(false);
  };

  const handleSubmit = async () => {
    if (!selectedLocation) {
      Alert.alert('Қате', 'Орынды таңдаңыз');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Қате', 'Сипаттаманы толтырыңыз');
      return;
    }

    setLoading(true);
    setAnalysisResult(null);

    try {
      const analysis = await analyzePollution(selectedLocation.address, description);

      const newPollution: PollutionData = {
        id: Date.now().toString(),
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
        address: selectedLocation.address,
        description: description.trim(),
        pollutionType,
        level: analysis.level,
        timestamp: Date.now(),
        aiAnalysis: analysis, // сохраняем полный анализ ИИ
      };

      await savePollutionData(newPollution);
      setAnalysisResult(analysis);

      setSelectedLocation(null);
      setDescription('');
      setPollutionType(POLLUTION_TYPES[0].value);
      setLevel('medium');
    } catch (error) {
      console.error(error);
      Alert.alert('Қате', 'Сақтау кезінде қате кетті. Қайталаңыз.');
    } finally {
      setLoading(false);
    }
  };

  const goToHistory = () => {
    router.push('/(tabs)/history');
  };

  const resetForm = () => {
    setSelectedLocation(null);
    setDescription('');
    setPollutionType(POLLUTION_TYPES[0].value);
    setLevel('medium');
    setAnalysisResult(null);
  };

  const getLevelColor = (level: PollutionAnalysis['level']) => {
    switch (level) {
      case 'high': return '#FF5252';
      case 'medium': return '#FFC107';
      case 'low': return '#4CAF50';
      default: return colors.text;
    }
  };

  const getLevelText = (level: PollutionAnalysis['level']) => {
    switch (level) {
      case 'high': return 'Жоғары';
      case 'medium': return 'Орташа';
      case 'low': return 'Төмен';
      default: return '';
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: colors.text }]}>Енгізу</Text>
        <Text style={[styles.subtitle, { color: colors.icon }]}>
          Ластану орнын картадан таңдаңыз
        </Text>

        <TouchableOpacity
          style={[styles.locationButton, { borderColor: colors.border }]}
          onPress={openMapModal}
        >
          <IconSymbol name="map.fill" size={24} color={colors.primary} />
          <Text style={[styles.locationButtonText, { color: colors.text }]}>
            {selectedLocation ? selectedLocation.address : 'Орынды таңдау'}
          </Text>
        </TouchableOpacity>

        {selectedLocation && (
          <View style={styles.coordinatesContainer}>
            <Text style={[styles.coordinates, { color: colors.icon }]}>
              Координаттар: {selectedLocation.latitude.toFixed(5)}, {selectedLocation.longitude.toFixed(5)}
            </Text>
          </View>
        )}

        <View style={styles.inputContainer}>
          <IconSymbol name="pencil" size={20} color={colors.icon} />
          <TextInput
            style={[styles.input, styles.textArea, { color: colors.text, borderColor: colors.border }]}
            placeholder="Сипаттама (міндетті)"
            placeholderTextColor={colors.icon}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
          />
        </View>

        <Text style={[styles.label, { color: colors.text }]}>Ластану түрі:</Text>
        <View style={styles.typeContainer}>
          {POLLUTION_TYPES.map((type) => (
            <TouchableOpacity
              key={type.value}
              style={[
                styles.typeButton,
                { borderColor: colors.border },
                pollutionType === type.value && { backgroundColor: colors.primary + '20', borderColor: colors.primary },
              ]}
              onPress={() => setPollutionType(type.value)}
            >
              <Text
                style={[
                  styles.typeText,
                  { color: colors.text },
                  pollutionType === type.value && { color: colors.primary, fontWeight: '600' },
                ]}
              >
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.text }]}>Ластану деңгейі (сіздің бағаңыз):</Text>
        <View style={styles.levelContainer}>
          {POLLUTION_LEVELS.map((lvl) => (
            <TouchableOpacity
              key={lvl.value}
              style={[
                styles.levelButton,
                { borderColor: colors.border },
                level === lvl.value && { backgroundColor: lvl.color + '20', borderColor: lvl.color },
              ]}
              onPress={() => setLevel(lvl.value as PollutionData['level'])}
            >
              <Text
                style={[
                  styles.levelText,
                  { color: colors.text },
                  level === lvl.value && { color: lvl.color, fontWeight: 'bold' },
                ]}
              >
                {lvl.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.submitButton, { backgroundColor: colors.primary }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.submitButtonText}>Сақтау және талдау</Text>
          )}
        </TouchableOpacity>

        {analysisResult && (
          <View style={[styles.resultContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.resultTitle, { color: colors.text }]}>Жасанды интеллект нәтижесі</Text>
            <View style={styles.levelContainer}>
              <Text style={[styles.levelLabel, { color: colors.text }]}>Анықталған ластану деңгейі:</Text>
              <Text style={[styles.levelValue, { color: getLevelColor(analysisResult.level) }]}>
                {getLevelText(analysisResult.level)}
              </Text>
            </View>
            <Text style={[styles.resultDescription, { color: colors.text }]}>
              {analysisResult.description}
            </Text>
            <Text style={[styles.recommendTitle, { color: colors.text }]}>Ұсыныстар:</Text>
            {analysisResult.recommendations.map((rec, idx) => (
              <View key={idx} style={styles.recommendItem}>
                <IconSymbol name="leaf" size={18} color={colors.primary} />
                <Text style={[styles.recommendText, { color: colors.text }]}>{rec}</Text>
              </View>
            ))}
            <TouchableOpacity
              style={[styles.historyButton, { borderColor: colors.primary }]}
              onPress={goToHistory}
            >
              <Text style={[styles.historyButtonText, { color: colors.primary }]}>
                Тарихты қарау
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={resetForm}>
              <Text style={[styles.resetText, { color: colors.icon }]}>Жаңа сұрау жіберу</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <Modal
        animationType="slide"
        transparent={false}
        visible={mapModalVisible}
        onRequestClose={cancelLocation}
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]} edges={['top', 'left', 'right', 'bottom']}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={cancelLocation} style={styles.modalClose}>
              <IconSymbol name="chevron.right" size={24} color={colors.text} />
              <Text style={[styles.modalCloseText, { color: colors.text }]}>Артқа</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={confirmLocation} style={styles.modalConfirm}>
              <Text style={[styles.modalConfirmText, { color: colors.primary }]}>Таңдау</Text>
            </TouchableOpacity>
          </View>

          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={currentLocation || {
              latitude: 46.8,
              longitude: 61.666,
              latitudeDelta: 0.05,
              longitudeDelta: 0.05,
            }}
            onPress={handleMapPress}
            showsUserLocation={true}
            showsMyLocationButton={false}
          >
            {tempLocation && (
              <Marker
                coordinate={tempLocation}
                pinColor={colors.primary}
                draggable
                onDragEnd={(e) => setTempLocation(e.nativeEvent.coordinate)}
              />
            )}
          </MapView>

          <View style={[styles.mapControls, { backgroundColor: colors.card }]}>
            <TouchableOpacity onPress={getCurrentLocationForMap} style={styles.locationControl}>
              <IconSymbol name="map.fill" size={24} color={colors.primary} />
              <Text style={[styles.locationControlText, { color: colors.text }]}>Менің орным</Text>
            </TouchableOpacity>
            {tempLocation && (
              <Text style={[styles.mapCoordinates, { color: colors.icon }]}>
                {tempLocation.latitude.toFixed(5)}, {tempLocation.longitude.toFixed(5)}
              </Text>
            )}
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
  scrollContent: {
    padding: 20,
    flexGrow: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 24,
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  locationButtonText: {
    fontSize: 16,
    marginLeft: 12,
    flex: 1,
  },
  coordinatesContainer: {
    marginBottom: 20,
  },
  coordinates: {
    fontSize: 12,
    marginTop: 4,
    marginLeft: 36,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginLeft: 8,
    fontSize: 16,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 8,
    marginTop: 8,
  },
  typeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  typeButton: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  typeText: {
    fontSize: 14,
  },
  levelContainer: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  levelButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    marginRight: 8,
  },
  levelText: {
    fontSize: 14,
    fontWeight: '500',
  },
  submitButton: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  resultContainer: {
    marginTop: 24,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  levelLabel: {
    fontSize: 16,
    marginRight: 8,
  },
  levelValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  resultDescription: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 16,
  },
  recommendTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  recommendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  recommendText: {
    fontSize: 15,
    marginLeft: 8,
    flex: 1,
  },
  historyButton: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 12,
  },
  historyButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  resetText: {
    textAlign: 'center',
    fontSize: 14,
    textDecorationLine: 'underline',
    marginTop: 8,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
  },
  modalClose: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 16,
    marginLeft: 4,
  },
  modalConfirm: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  modalConfirmText: {
    fontSize: 16,
    fontWeight: '600',
  },
  map: {
    flex: 1,
  },
  mapControls: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  locationControl: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationControlText: {
    fontSize: 14,
    marginLeft: 8,
  },
  mapCoordinates: {
    fontSize: 12,
  },
});