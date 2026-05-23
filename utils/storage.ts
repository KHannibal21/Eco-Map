// utils/storage.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PollutionData {
  id: string;
  latitude: number;
  longitude: number;
  address: string;
  description: string;
  pollutionType: string;
  level: 'high' | 'medium' | 'low';
  timestamp: number;
  aiAnalysis?: {
    level: 'high' | 'medium' | 'low';
    description: string;
    recommendations: string[];
  };
}

const STORAGE_KEY = '@pollution_history';

export async function savePollutionData(data: PollutionData): Promise<void> {
  try {
    const existing = await getPollutionHistory();
    const updated = [data, ...existing];
    if (updated.length > 50) updated.pop();
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('Failed to save pollution data:', error);
    throw error;
  }
}

export async function getPollutionHistory(): Promise<PollutionData[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    if (!json) return [];
    const history = JSON.parse(json) as PollutionData[];
    return history.sort((a, b) => b.timestamp - a.timestamp);
  } catch (error) {
    console.error('Failed to load pollution history:', error);
    return [];
  }
}

export async function deletePollutionItem(id: string): Promise<void> {
  try {
    const history = await getPollutionHistory();
    const filtered = history.filter(item => item.id !== id);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Failed to delete pollution item:', error);
    throw error;
  }
}

export async function clearPollutionHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear pollution history:', error);
    throw error;
  }
}