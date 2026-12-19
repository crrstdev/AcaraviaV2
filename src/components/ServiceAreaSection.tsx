import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { motion, useReducedMotion } from 'framer-motion';
import { Compass, Info, MapPin, Mountain } from 'lucide-react';
import {
  BROMO_MARKER_COORDS,
  SERVICE_REGION_GROUPS,
  SITE_CONFIG,
  type ServiceRegionGroup,
} from '../config/siteConfig';

type MapFocusKey = 'all' | ServiceRegionGroup['id'] | 'bromo';

function createPinIcon(color: string, label: string) {
  return L.divIcon({
    className: 'acaravia-map-pin',
    html: `<div style="display:flex;align-items:center;gap:6px;white-space:nowrap;transform:translate(-10px,-14px);">
      <span style="width:14px;height:14px;border-radius:9999px;background:${color};border:2px solid #050507;box-shadow:0 0 14px ${color};display:inline-block;flex-shrink:0;"></span>
      <span style="background:rgba(7,7,9,0.88);color:#f4f4f5;border:1px solid rgba(255,255,255,0.2);font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:0.08em;padding:2px 6px;border-radius:2px;">${label}</span>
    </div>`,
    iconSize: [120, 24],
    iconAnchor: [7, 12],
  });
}

export function ServiceAreaSection() {
  const prefersReduced = useReducedMotion();
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});
  const [activeFocus, setActiveFocus] = useState<MapFocusKey>('all');

  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;

    const map = L.map(mapElRef.current, {
      center: [-8.01, 112.71],
      zoom: 10,
      scrollWheelZoom: false,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    SERVICE_REGION_GROUPS.forEach((group) => {
      L.circle(group.center, {
        radius: group.radiusMeters,
        color: group.color,
        weight: 1.5,
        opacity: 0.85,
        fillColor: group.color,
        fillOpacity: 0.14,
      }).addTo(map);

      const marker = L.marker(group.center, {
        icon: createPinIcon(group.color, group.name),
      })
        .addTo(map)
        .bindPopup(
          `<div style="min-width:190px;padding:2px 0;">
            <div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:${group.color};letter-spacing:0.12em;">AREA ${group.code}</div>
            <div style="font-family:'Outfit',sans-serif;font-size:15px;font-weight:600;color:#fff;margin:2px 0 4px;">${group.name}</div>
            <div style="font-size:12px;color:#d4d4d8;line-height:1.45;">${group.summary}</div>
          </div>`,
        );

      markersRef.current[group.id] = marker;
    });

    const bromoMarker = L.marker(BROMO_MARKER_COORDS, {
      icon: createPinIcon('#f472b6', 'GUNUNG BROMO'),
    })
      .addTo(map)
      .bindPopup(
        `<div style="min-width:200px;padding:2px 0;">
          <div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#f472b6;letter-spacing:0.12em;">KAWASAN TNBTS</div>
          <div style="font-family:'Outfit',sans-serif;font-size:15px;font-weight:600;color:#fff;margin:2px 0 4px;">Gunung Bromo</div>
          <div style="font-size:12px;color:#d4d4d8;line-height:1.45;">Lokasi utama Bromo Landscape Photography &amp; Cinematic Videography (mengikuti ketentuan akses wisata).</div>
        </div>`,
      );
    markersRef.current.bromo = bromoMarker;

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = {};
    };
  }, []);

  const focusRegion = (key: MapFocusKey) => {
    setActiveFocus(key);
    const map = mapRef.current;
    if (!map) return;

    if (key === 'all') {
      map.flyTo([-8.01, 112.71], 10, { duration: 0.7 });
      map.closePopup();
      return;
    }

    if (key === 'bromo') {
      map.flyTo(BROMO_MARKER_COORDS, 12, { duration: 0.7 });
      markersRef.current.bromo?.openPopup();
      return;
    }

    const found = SERVICE_REGION_GROUPS.find((g) => g.id === key);
    if (found) {
      map.flyTo(found.center, found.zoom, { duration: 0.7 });
      markersRef.current[found.id]?.openPopup();
    }
  };

  return (
    <section
      id="service-area"
      aria-labelledby="service-area-heading"
      className="relative bg-[#050507] text-white py-20 sm:py-28 border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12 sm:space-y-14">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
              Our Service Area
            </p>
            <h2
              id="service-area-heading"
              className="font-display font-light text-3xl sm:text-5xl lg:text-[3.25rem] tracking-[-0.02em] leading-[1.08] text-white"
            >
              SERVING <span className="text-neon-gradient font-normal">MALANG RAYA.</span>
            </h2>
            <div className="h-[2px] w-20 bg-neon-gradient rounded-full" />
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-xl">
              ACARAVIA melayani jasa fotografi mahar wedding dan videografi panorama alam di wilayah
              Malang Raya.
            </p>
          </div>

          <a
            href={SITE_CONFIG.contact.googleMapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 text-xs font-medium tracking-[0.08em] uppercase text-zinc-200 border border-white/20 hover:border-cyan-400/70 bg-white/5 hover:bg-white/10 rounded-sm transition-colors shrink-0"
          >
            <Compass className="w-4 h-4 text-cyan-300" />
            <span>Open Map Reference</span>
          </a>
        </div>

        {/* Interactive Leaflet Map + Quick Focus Tabs */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="space-y-4"
        >
          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Fokus wilayah peta Malang Raya"
          >
            {(
              [
                { key: 'all', label: 'Semua Wilayah', color: '#22d3ee' },
                { key: 'kota-malang', label: 'Kota Malang', color: '#22d3ee' },
                { key: 'kota-batu', label: 'Kota Batu', color: '#8b5cf6' },
                { key: 'kabupaten-malang', label: 'Kabupaten Malang', color: '#ec4899' },
                { key: 'bromo', label: 'Gunung Bromo', color: '#f472b6' },
              ] as const
            ).map((tab) => {
              const selected = activeFocus === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => focusRegion(tab.key)}
                  className={`inline-flex items-center gap-2 min-h-[40px] px-4 text-xs font-medium tracking-[0.04em] border rounded-sm transition-all cursor-pointer ${
                    selected
                      ? 'bg-white/10 text-white border-cyan-400/80'
                      : 'bg-[#0b0b0f] text-zinc-400 border-white/12 hover:text-white hover:border-white/30'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: tab.color }}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="acaravia-map relative w-full h-[340px] sm:h-[420px] lg:h-[460px] border border-white/15 overflow-hidden bg-[#0b0b0f]">
            <div ref={mapElRef} className="w-full h-full z-10" />
          </div>
        </motion.div>

        {/* Three Administrative Regions Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {SERVICE_REGION_GROUPS.map((group) => (
            <div
              key={group.id}
              className="neon-border-card bg-[#0b0b10] border border-white/12 p-6 space-y-5 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: group.color }}
                    />
                    <h3 className="font-display text-lg font-medium tracking-[0.06em] text-white">
                      {group.code}. {group.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => focusRegion(group.id)}
                    className="font-mono text-[10px] uppercase tracking-[0.12em] text-cyan-300 hover:text-white cursor-pointer"
                  >
                    Lihat Peta
                  </button>
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed">{group.summary}</p>

                <ul className="flex flex-wrap gap-2">
                  {group.districts.map((district) => (
                    <li
                      key={district}
                      className="text-xs text-zinc-200 bg-white/[0.04] border border-white/10 px-2.5 py-1 rounded-sm"
                    >
                      {district}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* Service Coverage Policy Notes (No Free Transport Claim) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0b0b10] border border-white/10 p-5 space-y-2">
            <MapPin className="w-4 h-4 text-cyan-300" />
            <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
              Area utama pelayanan: <strong className="text-white">Malang Raya</strong>.
            </p>
          </div>
          <div className="bg-[#0b0b10] border border-white/10 p-5 space-y-2">
            <Info className="w-4 h-4 text-violet-300" />
            <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
              Layanan fotografi mahar dapat dipesan sesuai kesepakatan lokasi.
            </p>
          </div>
          <div className="bg-[#0b0b10] border border-white/10 p-5 space-y-2">
            <Mountain className="w-4 h-4 text-fuchsia-300" />
            <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
              Layanan videografi Bromo mengikuti lokasi dan ketentuan akses kawasan wisata.
            </p>
          </div>
          <div className="bg-[#0b0b10] border border-white/10 p-5 space-y-2">
            <Compass className="w-4 h-4 text-cyan-300" />
            <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
              Di luar wilayah Malang Raya dapat menghubungi admin untuk konfirmasi ketersediaan dan
              biaya perjalanan.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
