import React from 'react';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import { MapPin } from 'lucide-react';

// Clean inline SVG marker icon so Leaflet works reliably without external asset broken links
const markerIcon = new L.DivIcon({
  className: 'matloop-osm-marker',
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#234E4B;border:3px solid #A8E63A;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const buyerIcon = new L.DivIcon({
  className: 'matloop-osm-hub-marker',
  html: `<div style="width:16px;height:16px;border-radius:9999px;background:#A8E63A;border:3px solid #171B19;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

export default function OpenStreetMapPanel({
  listings = [],
  buyerLocation = null,
  height = '320px',
}) {
  const { t } = useTranslation();
  const validListings = listings.filter((m) => m.latitude != null && m.longitude != null);
  const center =
    validListings.length > 0
      ? [validListings[0].latitude, validListings[0].longitude]
      : buyerLocation
      ? [buyerLocation.lat, buyerLocation.lng]
      : [12.9716, 77.5946];

  return (
    <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] overflow-hidden">
      <div className="px-4 py-3 border-b border-[#E2E3DC] dark:border-[#2D3932] flex flex-wrap items-center justify-between gap-2 bg-[#F5F2EC]/70 dark:bg-[#151D1A]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#171B19] dark:text-[#F2F4EF]">
          <MapPin size={14} className="text-[#234E4B] dark:text-[#B5F36A]" />
          <span>{t('components.mapTitle')}</span>
        </div>
        <span className="text-[11px] font-mono-spec text-[#737B76] dark:text-[#A8B2AA]">
          {t('components.mapAttribution')} • {t('components.approxPrivacy')}
        </span>
      </div>

      <div style={{ height }} className="w-full z-0">
        <MapContainer center={center} zoom={11} scrollWheelZoom={false} className="w-full h-full z-0">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {buyerLocation && (
            <Marker position={[buyerLocation.lat, buyerLocation.lng]} icon={buyerIcon}>
              <Popup>
                <div className="text-xs font-sans">
                  <strong>{buyerLocation.label || 'Reference Zone'}</strong>
                  <div className="text-[#777D78]">Search center for straight-line Haversine filtering</div>
                </div>
              </Popup>
            </Marker>
          )}

          {validListings.map((m) => (
            <React.Fragment key={m.id}>
              <Circle
                center={[m.latitude, m.longitude]}
                radius={650}
                pathOptions={{ color: '#234E4B', fillColor: '#A8E63A', fillOpacity: 0.16, weight: 1.5 }}
              />
              <Marker position={[m.latitude, m.longitude]} icon={markerIcon}>
                <Popup>
                  <div className="text-xs space-y-1 font-sans">
                    <div className="font-bold text-[#171B19]">{m.title}</div>
                    <div className="text-[#777D78]">{m.publicLocationLabel || m.city || 'Verified Zone'}</div>
                    <div className="font-semibold text-[#234E4B]">
                      {m.availableQuantity} {m.unit} available
                    </div>
                    {m.distanceKm != null && (
                      <div className="text-[11px] text-[#777D78]">
                        ~{m.distanceKm} km straight-line (Haversine)
                      </div>
                    )}
                  </div>
                </Popup>
              </Marker>
            </React.Fragment>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
