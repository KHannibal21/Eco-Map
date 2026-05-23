import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getMapFocus } from '@/utils/mapFocus';
import { getPollutionHistory, PollutionData } from '@/utils/storage';
import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const getMarkerColor = (level: PollutionData['level']) => {
  switch (level) {
    case 'high': return '#FF5252';
    case 'medium': return '#FFC107';
    case 'low': return '#4CAF50';
    default: return '#888';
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

export default function MapScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);

  const [userLocation, setUserLocation] = useState<Region | null>(null);
  const [markers, setMarkers] = useState<PollutionData[]>([]);
  const [selectedMarker, setSelectedMarker] = useState<PollutionData | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [locationError, setLocationError] = useState<string | null>(null);

  const loadMarkers = async () => {
    try {
      const history = await getPollutionHistory();
      setMarkers(history);
    } catch (error) {
      console.error(error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadMarkers();
    }, [])
  );

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setLocationError('Геолокацияға рұқсат берілмеді. Картаны қолмен жылжытыңыз.');
          setLoading(false);
          const defaultRegion = {
            latitude: 46.8,
            longitude: 61.666,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          };
          setUserLocation(defaultRegion);
          return;
        }

        const location = await Location.getCurrentPositionAsync({});
        const { latitude, longitude } = location.coords;
        const region = {
          latitude,
          longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        };
        setUserLocation(region);
        if (mapRef.current) {
          mapRef.current.animateToRegion(region, 1000);
        }
      } catch (error) {
        console.error(error);
        setLocationError('Орынды анықтау мүмкін болмады.');
        const defaultRegion = {
          latitude: 46.8,
          longitude: 61.666,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        };
        setUserLocation(defaultRegion);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useFocusEffect(
    useCallback(() => {
      const focus = getMapFocus();
      if (focus && mapRef.current) {
        mapRef.current.animateToRegion(
          {
            latitude: focus.latitude,
            longitude: focus.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          },
          500
        );
      }
    }, [])
  );

  const centerToUserLocation = () => {
    if (userLocation && mapRef.current) {
      mapRef.current.animateToRegion(userLocation, 1000);
    } else {
      Alert.alert('Орын жоқ', 'Ағымдағы орынды анықтау мүмкін емес.');
    }
  };

  const handleMarkerPress = (marker: PollutionData) => {
    setSelectedMarker(marker);
    setModalVisible(true);
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.text }]}>Карта жүктелуде...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <View style={styles.mapContainer}>
        {userLocation ? (
          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={userLocation}
            showsUserLocation={true}
            showsMyLocationButton={false}
            showsCompass={false}
          >
            {markers.map((marker) => (
              <Marker
                key={marker.id}
                coordinate={{
                  latitude: marker.latitude,
                  longitude: marker.longitude,
                }}
                title={marker.address}
                description={marker.description}
                pinColor={getMarkerColor(marker.level)}
                onPress={() => handleMarkerPress(marker)}
              />
            ))}
          </MapView>
        ) : (
          <View style={[styles.errorContainer, { backgroundColor: colors.card }]}>
            <Text style={[styles.errorText, { color: colors.text }]}>
              {locationError || 'Картаны жүктеу мүмкін болмады.'}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.locationButton, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={centerToUserLocation}
          activeOpacity={0.7}
        >
          <IconSymbol name="map.fill" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]} edges={['top', 'left', 'right', 'bottom']}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Ластану мәліметі</Text>
              <Text style={[styles.modalAddress, { color: colors.text }]}>{selectedMarker?.address}</Text>
              <Text style={[styles.modalCoordinates, { color: colors.icon }]}>
                {selectedMarker?.latitude.toFixed(5)}, {selectedMarker?.longitude.toFixed(5)}
              </Text>
              <Text style={[styles.modalDescription, { color: colors.text }]}>
                {selectedMarker?.description}
              </Text>
              <View style={styles.modalLevelContainer}>
                <Text style={[styles.modalLevelLabel, { color: colors.text }]}>Ластану деңгейі:</Text>
                <Text
                  style={[
                    styles.modalLevelValue,
                    { color: getMarkerColor(selectedMarker?.level || 'medium') },
                  ]}
                >
                  {getLevelText(selectedMarker?.level || 'medium')}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.closeButton, { backgroundColor: colors.primary }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.closeButtonText}>Жабу</Text>
              </TouchableOpacity>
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
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
  },
  locationButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    borderWidth: 1,
  },
  modalContainer: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  modalAddress: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  modalCoordinates: {
    fontSize: 12,
    marginBottom: 12,
  },
  modalDescription: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 16,
  },
  modalLevelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalLevelLabel: {
    fontSize: 16,
    marginRight: 8,
  },
  modalLevelValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeButton: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});