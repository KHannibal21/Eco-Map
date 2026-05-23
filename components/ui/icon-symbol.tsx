// components/ui/icon-symbol.tsx

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolViewProps, SymbolWeight } from 'expo-symbols';
import { ComponentProps } from 'react';
import { OpaqueColorValue, type StyleProp, type TextStyle } from 'react-native';

type IconMapping = Record<SymbolViewProps['name'], ComponentProps<typeof MaterialIcons>['name']>;
type IconSymbolName = keyof typeof MAPPING;

/**
 * Полное соответствие имён SF Symbol → Material Icon.
 * Все иконки, используемые в приложении.
 */
const MAPPING = {
  // Основные навигационные иконки
  'house.fill': 'home',           // Главный экран
  'map.fill': 'map',              // Карта
  pencil: 'edit',                 // Ввод данных
  'clock.fill': 'history',        // История
  'info.circle': 'info',          // Информация

  // Иконки для экосоветов и фактов
  trash: 'delete',                // Мусор, удаление
  water: 'water-drop',            // Вода
  leaf: 'grass',                  // Растения, экология
  earth: 'public',                // Планета, ресурсы
  air: 'air',                     // Воздух (доступно в MaterialIcons)

  // Иконки для навигации (стрелки и т.п.)
  'paperplane.fill': 'send',
  'chevron.left.forwardslash.chevron.right': 'code',
  'chevron.right': 'chevron-right',
} as IconMapping;

/**
 * Универсальный компонент иконки.
 * На iOS использует SF Symbol, на Android и Web – Material Icons.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}