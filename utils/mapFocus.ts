// utils/mapFocus.ts

export interface MapFocusLocation {
  latitude: number;
  longitude: number;
  address?: string;
}

let pendingFocus: MapFocusLocation | null = null;

export function setMapFocus(location: MapFocusLocation) {
  pendingFocus = location;
}

export function getMapFocus(): MapFocusLocation | null {
  const focus = pendingFocus;
  pendingFocus = null; // очищаем после получения
  return focus;
}