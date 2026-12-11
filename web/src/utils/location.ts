import type { Booking, Coordinates } from '../types';

export function requestBrowserLocation(): Promise<Coordinates> {
  if (typeof window === 'undefined' || !('geolocation' in navigator)) {
    return Promise.reject(new Error('Geolocation is not supported by your browser.'));
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          latitude: parseFloat(position.coords.latitude.toFixed(6)),
          longitude: parseFloat(position.coords.longitude.toFixed(6)),
        };
        resolve(coords);
      },
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            reject(new Error('Location permission was denied.'));
            break;
          case error.POSITION_UNAVAILABLE:
            reject(new Error('Location information is unavailable.'));
            break;
          case error.TIMEOUT:
            reject(new Error('Location request timed out.'));
            break;
          default:
            reject(new Error('Could not get your location.'));
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  });
}

export function openDirectionsForBooking(booking: Booking, userCoordinates?: Coordinates | null) {
  if (booking.service_latitude == null || booking.service_longitude == null) {
    alert('This booking does not have a saved service location.');
    return;
  }

  const destLat = Number(booking.service_latitude);
  const destLng = Number(booking.service_longitude);

  if (!Number.isFinite(destLat) || !Number.isFinite(destLng)) {
    alert('Invalid service coordinates.');
    return;
  }

  let url = `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLng}`;
  if (userCoordinates && Number.isFinite(userCoordinates.latitude) && Number.isFinite(userCoordinates.longitude)) {
    url += `&origin=${userCoordinates.latitude},${userCoordinates.longitude}`;
  }

  window.open(url, '_blank', 'noopener,noreferrer');
}

export function calculateHaversineDistance(
  lat1?: number | string | null,
  lon1?: number | string | null,
  lat2?: number | string | null,
  lon2?: number | string | null,
): number | null {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const nLat1 = typeof lat1 === 'string' ? parseFloat(lat1) : Number(lat1);
  const nLon1 = typeof lon1 === 'string' ? parseFloat(lon1) : Number(lon1);
  const nLat2 = typeof lat2 === 'string' ? parseFloat(lat2) : Number(lat2);
  const nLon2 = typeof lon2 === 'string' ? parseFloat(lon2) : Number(lon2);

  if (isNaN(nLat1) || isNaN(nLon1) || isNaN(nLat2) || isNaN(nLon2)) return null;

  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371.0; // Earth mean radius in km
  const dLat = toRad(nLat2 - nLat1);
  const dLon = toRad(nLon2 - nLon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(nLat1)) * Math.cos(toRad(nLat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const clampedA = Math.min(1, Math.max(0, a));
  const c = 2 * Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA));
  const d = R * c;
  return Math.round(d * 10) / 10;
}

export function formatDistance(distanceKm?: number | string | null): string {
  if (distanceKm == null) return '';
  const num = typeof distanceKm === 'string' ? parseFloat(distanceKm) : Number(distanceKm);
  if (isNaN(num)) return '';
  if (num === 0) return '0 km away';
  if (num > 0 && num < 0.1) return '< 0.1 km away';
  const rounded = Math.round(num * 10) / 10;
  return `${rounded} km away`;
}

