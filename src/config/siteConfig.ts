export const SITE_IMAGES = {
  // Wedding Mahar Photography (Portrait / Luxury Dark Editorial)
  maharMoney: '/src/assets/images/mahar_hero_money_1797689796911.jpg',
  maharRings: '/src/assets/images/mahar_rings_luxury_1797689797017.jpg',
  maharGold: '/src/assets/images/mahar_gold_jewelry_1797689797232.jpg',
  maharFloral: '/src/assets/images/mahar_floral_decor_1797689797535.jpg',
  maharMinimalist: '/src/assets/images/mahar_minimalist_1797689798042.jpg',
  maharAccessories: '/src/assets/images/mahar_accessories_1797689795274.jpg',

  // Authentic Mount Bromo Landscape & Cinematic Nature
  bromoHeroVertical: '/src/assets/images/bromo_hero_vertical_1797689820106.jpg',
  bromoNatureVertical: '/src/assets/images/bromo_nature_vertical_1797689845520.jpg',
  bromoPenanjakan: '/src/assets/images/bromo_penanjakan_sunrise_1797689820001.jpg',
  bromoSeaOfSand: '/src/assets/images/bromo_sea_of_sand_1797689822190.jpg',
  bromoCraterRim: '/src/assets/images/bromo_crater_rim_1797689820049.jpg',
  bromoSavana: '/src/assets/images/bromo_savana_teletubbies_1797689818623.jpg',
  bromoAerial: '/src/assets/images/bromo_video_aerial_1797689824558.jpg',
  bromoJourney: '/src/assets/images/bromo_journey_road_1797689849183.jpg',
  bromoSunset: '/src/assets/images/bromo_golden_sunset_1797689846465.jpg',
} as const;

export interface HeroPanelItem {
  number: string;
  label: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  objectPosition?: string;
  targetSection: string;
  accentOverlay: string;
}

export interface MaharItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  imageAlt: string;
  objectPosition?: string;
  lightingNote: string;
}

export interface BromoLandscapeItem {
  id: string;
  title: string;
  location: string;
  elevation: string;
  description: string;
  image: string;
  imageAlt: string;
  objectPosition?: string;
  aspectClass: string;
  isFeaturedFull?: boolean;
}

export interface BromoVideoItem {
  id: string;
  title: string;
  category: string;
  duration: string;
  description: string;
  poster: string;
  posterAlt: string;
  /**
   * Optional real video URL (MP4 direct link or YouTube watch/embed URL).
   * Leave empty string '' when video reel has not been uploaded yet;
   * the player will transparently display an honest poster preview state
   * rather than simulating fake playback.
   */
  videoUrl: string;
}

export type ServiceId = 'wedding-mahar' | 'bromo-experience';

export interface PrimaryServiceItem {
  id: ServiceId;
  categoryCode: string;
  title: string;
  bookingOption: BookingServiceOption;
  description: string;
  fullDescription: string;
  serviceAreaLabel: string;
  image: string;
  imageAlt: string;
  objectPosition?: string;
  highlights: string[];
  notes: string[];
}

export type BookingServiceOption =
  | 'Wedding Mahar Photography'
  | 'Bromo Landscape Photography'
  | 'Bromo Cinematic Videography';

export const BOOKING_SERVICE_OPTIONS: BookingServiceOption[] = [
  'Wedding Mahar Photography',
  'Bromo Landscape Photography',
  'Bromo Cinematic Videography',
];

export interface ServiceRegionGroup {
  id: 'kota-malang' | 'kota-batu' | 'kabupaten-malang';
  code: string;
  name: string;
  center: [number, number];
  zoom: number;
  radiusMeters: number;
  color: string;
  summary: string;
  districts: string[];
}

export const SITE_CONFIG = {
  brandName: 'ACARAVIA',
  brandSubtitle: 'Photography & Videography',
  domain: 'https://acaravia.com',
  city: 'Malang Raya',
  region: 'Jawa Timur, Indonesia',
  foundedYear: 2026,
  tagline: 'WE. ARE. ONE.',
  heroSubheadline: 'CAPTURE MOMENTS. CREATE STORIES.',
  heroDescription:
    'A creative photography and videography experience inspired by meaningful moments and the beauty of nature.',
  seo: {
    defaultTitle: 'ACARAVIA – Wedding Mahar Photography & Bromo Cinematic Videography Malang',
    defaultDescription:
      'ACARAVIA menyediakan jasa fotografi mahar wedding dan videografi cinematic panorama Gunung Bromo untuk wilayah Malang Raya.',
    keywords:
      'Fotografi mahar Malang, Jasa foto mahar wedding Malang, Fotografer mahar Malang, Videografi Gunung Bromo, Cinematic Bromo, Fotografi landscape Bromo, Jasa videografi Malang, Fotografi Malang Raya',
  },
  contact: {
    companyName: 'ACARAVIA',
    address: 'Malang Raya, Jawa Timur, Indonesia',
    whatsappDisplay: '+62 812-3456-7890',
    // Ganti nomor ini (kode negara, hanya angka) agar pesanan langsung masuk ke WhatsApp admin ACARAVIA
    whatsappNumber: '6281234567890',
    email: 'hello@acaravia.com',
    instagramHandle: '@acaravia.studio',
    instagramUrl: 'https://instagram.com/acaravia.studio',
    tiktokHandle: '@acaravia.studio',
    tiktokUrl: 'https://tiktok.com/@acaravia.studio',
    hours: 'Setiap hari, 08:00 – 21:00 WIB (Jadwal Bromo menyesuaikan jam sunrise)',
    googleMapsLink: 'https://www.google.com/maps/search/?api=1&query=Malang+Raya+Mount+Bromo+East+Java',
  },
  about: {
    label: 'ABOUT ACARAVIA',
    headline: 'CREATING VISUAL STORIES WITH MEANING.',
    description:
      'ACARAVIA is a creative photography and videography service focused on capturing the elegance of wedding mahar and the extraordinary beauty of Mount Bromo.',
    extended:
      'Kami percaya dua hal memiliki kekuatan emosional abadi: detail berharga dalam sebuah mahar pernikahan yang disiapkan dengan penuh niat, serta keagungan panorama Gunung Bromo saat cahaya pertama menyentuh kabut kaldera. Berbasis di Malang Raya, setiap frame dikerjakan dengan standar visual dark-cinematic yang bersih dan berkarakter.',
    philosophies: [
      {
        code: '01',
        title: 'Creativity',
        description: 'Komposisi artistik yang terkurasi agar setiap mahar dan lanskap Bromo tampil unik serta bernilai estetis tinggi.',
      },
      {
        code: '02',
        title: 'Detail',
        description: 'Presisi pencahayaan mikro untuk tekstur emas, berlian, bunga, dan serat kertas mahar maupun detail kawah Bromo.',
      },
      {
        code: '03',
        title: 'Visual Storytelling',
        description: 'Membangun suasana, ritme, dan emosi melalui framing editorial dan pergerakan kamera sinematik.',
      },
      {
        code: '04',
        title: 'Natural Beauty',
        description: 'Menghormati warna autentik kabut, pasir vulkanik, savana, dan langit sunrise Gunung Bromo tanpa rekayasa berlebihan.',
      },
      {
        code: '05',
        title: 'Professional Experience',
        description: 'Komunikasi jelas sejak konsultasi jadwal, penyesuaian lokasi di Malang Raya, hingga serah terima file resolusi penuh.',
      },
    ],
  },
} as const;

export const HERO_PANELS: HeroPanelItem[] = [
  {
    number: '01',
    label: '01 · WEDDING MAHAR',
    title: 'WEDDING MAHAR',
    description: 'Visual fotografi mahar wedding yang elegan, eksklusif, dan artistik.',
    image: SITE_IMAGES.maharMoney,
    imageAlt: 'Fotografi mahar uang pernikahan elegan dalam kotak kaca perunggu dengan pencahayaan sinematik ACARAVIA Malang',
    objectPosition: 'center center',
    targetSection: '#wedding-mahar',
    accentOverlay: 'from-cyan-950/60 via-black/30 to-black/90',
  },
  {
    number: '02',
    label: '02 · BROMO LANDSCAPE',
    title: 'BROMO LANDSCAPE',
    description: 'Panorama Gunung Bromo dengan pegunungan, lautan pasir, kabut, dan suasana matahari terbit.',
    image: SITE_IMAGES.bromoHeroVertical,
    imageAlt: 'Foto panorama Gunung Bromo, Gunung Batok, dan Semeru muncul dari lautan kabut saat matahari terbit',
    objectPosition: 'center 42%',
    targetSection: '#bromo-landscape',
    accentOverlay: 'from-violet-950/50 via-black/25 to-black/90',
  },
  {
    number: '03',
    label: '03 · CINEMATIC NATURE',
    title: 'CINEMATIC NATURE',
    description: 'Video panorama alam Gunung Bromo dengan suasana cinematic, kawah, lautan pasir, dan langit dramatis.',
    image: SITE_IMAGES.bromoNatureVertical,
    imageAlt: 'Cuplikan sinematik kawah Gunung Bromo berasap di bawah awan dramatis senja cyan dan magenta',
    objectPosition: 'center 40%',
    targetSection: '#bromo-motion',
    accentOverlay: 'from-fuchsia-950/55 via-black/28 to-black/90',
  },
];

export const MAHAR_COLLECTION: MaharItem[] = [
  {
    id: 'mahar-uang',
    title: 'Mahar Uang Dekorasi Elegan',
    subtitle: 'Money Dowry Art',
    description:
      'Komposisi shadowbox kaca dan bingkai perunggu yang menonjolkan kerapian lipatan uang, kilau aksen emas, dan tekstur bunga kering secara artistik.',
    image: SITE_IMAGES.maharMoney,
    imageAlt: 'Jasa foto mahar uang pernikahan dengan dekorasi bunga anggrek putih elegan di Malang',
    objectPosition: 'center center',
    lightingNote: 'Chiaroscuro gold rim light',
  },
  {
    id: 'mahar-cincin',
    title: 'Mahar Cincin Pernikahan',
    subtitle: 'Wedding Ring Macro',
    description:
      'Pengambilan macro resolusi tinggi untuk menangkap pantulan berlian, detail grafir cincin, serta tekstur beludru dan pita sutra secara dramatis.',
    image: SITE_IMAGES.maharRings,
    imageAlt: 'Fotografi macro mahar cincin pernikahan emas dan berlian di atas kotak beludru hitam',
    objectPosition: 'center center',
    lightingNote: 'Directional specular spotlight',
  },
  {
    id: 'mahar-emas',
    title: 'Mahar Emas & Perhiasan',
    subtitle: 'Gold & Fine Jewelry',
    description:
      'Tata letak still-life eksklusif bagi kalung emas, anting, dan logam mulia di atas permukaan batu gelap untuk mempertahankan warna emas yang autentik.',
    image: SITE_IMAGES.maharGold,
    imageAlt: 'Foto mahar emas batangan logam mulia dan perhiasan pernikahan di atas batu gelap Malang',
    objectPosition: 'center center',
    lightingNote: 'Diffused soft metallic fill',
  },
  {
    id: 'mahar-bunga',
    title: 'Mahar Dekorasi Bunga',
    subtitle: 'Botanical Styling',
    description:
      'Nuansa romantis dari anggrek putih, daun eucalyptus, kubah kaca, dan kayu walnut yang direkam dengan kedalaman ruang lembut dan elegan.',
    image: SITE_IMAGES.maharFloral,
    imageAlt: 'Fotografi mahar pernikahan dengan dekorasi bunga anggrek putih dan kubah kaca kayu',
    objectPosition: 'center center',
    lightingNote: 'Moody side window bounce',
  },
  {
    id: 'mahar-minimalis',
    title: 'Mahar Konsep Minimalis',
    subtitle: 'Architectural Frame',
    description:
      'Pendekatan bersih dengan kotak kaca geometris beraksen kuningan matte di atas travertine gelap untuk estetika modern yang tak lekang waktu.',
    image: SITE_IMAGES.maharMinimalist,
    imageAlt: 'Foto mahar pernikahan konsep minimalis dalam kotak kaca geometris kuningan matte',
    objectPosition: 'center center',
    lightingNote: 'Balanced low-key studio light',
  },
  {
    id: 'mahar-aksesoris',
    title: 'Detail Wedding Accessories',
    subtitle: 'Heirloom Flat-Lay',
    description:
      'Arsip flat-lay pelengkap mahar seperti kotak beludru bordir, renda veil, hiasan rambut mutiara, pita sutra, hingga amplop wax seal.',
    image: SITE_IMAGES.maharAccessories,
    imageAlt: 'Flat-lay detail aksesoris pernikahan kotak beludru mahar, veil renda, mutiara, dan wax seal',
    objectPosition: 'center center',
    lightingNote: 'Sculpted top-side key light',
  },
];

export const BROMO_LANDSCAPES: BromoLandscapeItem[] = [
  {
    id: 'bromo-penanjakan',
    title: 'Gunung Bromo dari Viewpoint Penanjakan',
    location: 'Penanjakan · Tengger Caldera',
    elevation: '2.770 mdpl',
    description:
      'Panorama fajar ikonik memperlihatkan siluet Gunung Batok berlekuk tegas, asap kawah Gunung Bromo, dan puncak Semeru di kejauhan di atas lautan kabut pagi.',
    image: SITE_IMAGES.bromoPenanjakan,
    imageAlt: 'Panorama sunrise Gunung Bromo, Gunung Batok, dan Semeru dari viewpoint Penanjakan',
    objectPosition: 'center 48%',
    aspectClass: 'aspect-[16/9] lg:aspect-[21/9]',
    isFeaturedFull: true,
  },
  {
    id: 'bromo-lautan-pasir',
    title: 'Lautan Pasir & Gunung Batok',
    location: 'Lautan Pasir Bromo',
    elevation: '2.100 mdpl',
    description:
      'Hamparan pasir vulkanik gelap berpadu jejak roda melengkung menuju kerucut Gunung Batok di bawah awan dramatis yang terbelah cahaya emas.',
    image: SITE_IMAGES.bromoSeaOfSand,
    imageAlt: 'Fotografi landscape Lautan Pasir Gunung Bromo dan kerucut Gunung Batok di bawah langit dramatis',
    objectPosition: 'center 52%',
    aspectClass: 'aspect-[16/9]',
  },
  {
    id: 'bromo-kawah',
    title: 'Kawah Gunung Bromo',
    location: 'Bibir Kawah Bromo',
    elevation: '2.329 mdpl',
    description:
      'Tekstur tajam punggung kaldera abu vulkanik dengan kepulan uap belerang yang tersinari cahaya matahari pagi keemasan.',
    image: SITE_IMAGES.bromoCraterRim,
    imageAlt: 'Pemandangan kawah Gunung Bromo berasap dengan cahaya keemasan saat matahari terbit',
    objectPosition: 'center 50%',
    aspectClass: 'aspect-[16/9]',
  },
  {
    id: 'bromo-savana',
    title: 'Savana Bromo & Bukit Teletubbies',
    location: 'Savana Selatan Tengger',
    elevation: '2.050 mdpl',
    description:
      'Perbukitan hijau membulat khas Bukit Teletubbies yang diselimuti pita kabut lembah tipis di antara tebing kaldera megah.',
    image: SITE_IMAGES.bromoSavana,
    imageAlt: 'Panorama Savana Bromo dan Bukit Teletubbies hijau berkabut di pagi hari',
    objectPosition: 'center 55%',
    aspectClass: 'aspect-[16/9]',
  },
  {
    id: 'bromo-langit-dramatis',
    title: 'Panorama Senja & Kabut Kaldera',
    location: 'Rim Kaldera Tengger',
    elevation: '2.400 mdpl',
    description:
      'Perpaduan langit senja amber-violet dengan kabut tebal yang mengalir tenang mengelilingi punggung pegunungan Bromo.',
    image: SITE_IMAGES.bromoSunset,
    imageAlt: 'Panorama pegunungan Bromo berkabut dengan pemandangan langit senja dramatis',
    objectPosition: 'center 45%',
    aspectClass: 'aspect-[16/9] lg:aspect-[21/9]',
    isFeaturedFull: true,
  },
];

export const BROMO_VIDEOS: BromoVideoItem[] = [
  {
    id: 'vid-sunrise',
    title: 'Cinematic Sunrise Bromo',
    category: 'Sunrise Reel',
    duration: '01:45',
    description: 'Transisi cahaya fajar dari blue hour hingga sinar emas pertama menerpa kaldera Bromo, Gunung Batok, dan Semeru.',
    poster: SITE_IMAGES.bromoPenanjakan,
    posterAlt: 'Thumbnail video cinematic sunrise Gunung Bromo dari Penanjakan',
    videoUrl: '',
  },
  {
    id: 'vid-drone',
    title: 'Drone Panorama Gunung Bromo',
    category: 'Aerial 4K',
    duration: '02:10',
    description: 'Pengambilan gambar udara menyusuri bibir kaldera dan asap kawah Bromo pada senja twilight cyan dan magenta.',
    poster: SITE_IMAGES.bromoAerial,
    posterAlt: 'Thumbnail video drone panorama Gunung Bromo dan lautan pasir dari udara saat senja',
    videoUrl: '',
  },
  {
    id: 'vid-sand-aerial',
    title: 'Lautan Pasir dari Udara',
    category: 'Aerial Landscape',
    duration: '01:30',
    description: 'Perspektif luas gurun abu vulkanik dan lekukan lembah menuju Gunung Batok dalam atmosfer kontras tinggi.',
    poster: SITE_IMAGES.bromoSeaOfSand,
    posterAlt: 'Thumbnail video lautan pasir Bromo dari udara',
    videoUrl: '',
  },
  {
    id: 'vid-journey',
    title: 'Perjalanan Menuju Kawasan Bromo',
    category: 'Atmospheric Journey',
    duration: '01:55',
    description: 'Sorot lampu kendaraan 4x4 membelah kabut dingin jalur pegunungan Tengger sebelum fajar menyingsing.',
    poster: SITE_IMAGES.bromoJourney,
    posterAlt: 'Thumbnail video perjalanan berkabut menuju Gunung Bromo sebelum fajar',
    videoUrl: '',
  },
  {
    id: 'vid-savana',
    title: 'Panorama Savana & Kabut',
    category: 'Nature Motion',
    duration: '01:40',
    description: 'Gerakan perlahan kabut dan awan yang menyapu bukit hijau Savana Bromo dan Bukit Teletubbies.',
    poster: SITE_IMAGES.bromoSavana,
    posterAlt: 'Thumbnail video panorama savana dan awan kabut di kawasan Gunung Bromo',
    videoUrl: '',
  },
  {
    id: 'vid-crater',
    title: 'Pemandangan Kawah Bromo',
    category: 'Crater Sequence',
    duration: '01:25',
    description: 'Visual sinematik kepulan uap belerang yang naik dari kedalaman kawah di antara dinding abu vulkanik.',
    poster: SITE_IMAGES.bromoCraterRim,
    posterAlt: 'Thumbnail video pemandangan kawah Gunung Bromo berasap',
    videoUrl: '',
  },
  {
    id: 'vid-golden-hour',
    title: 'Golden Hour & Sunset Pegunungan',
    category: 'Twilight Film',
    duration: '02:05',
    description: 'Atmosfer hening saat matahari tenggelam di balik punggung kaldera dengan gradasi warna langit yang dramatis.',
    poster: SITE_IMAGES.bromoSunset,
    posterAlt: 'Thumbnail video golden hour dan sunset pegunungan Bromo',
    videoUrl: '',
  },
  {
    id: 'vid-mist',
    title: 'Kabut & Awan di Kawasan Pegunungan',
    category: 'Cloud Timelapse',
    duration: '01:18',
    description: 'Ritme pergerakan awan rendah yang menyelimuti lembah Tengger dengan ketenangan visual bernuansa film dokumenter.',
    poster: SITE_IMAGES.bromoHeroVertical,
    posterAlt: 'Thumbnail video kabut dan awan pegunungan Bromo',
    videoUrl: '',
  },
];

export const PRIMARY_SERVICES: PrimaryServiceItem[] = [
  {
    id: 'wedding-mahar',
    categoryCode: 'CATEGORY 01',
    title: 'WEDDING MAHAR PHOTOGRAPHY',
    bookingOption: 'Wedding Mahar Photography',
    description:
      'Professional and artistic photography dedicated to capturing the beauty and details of wedding dowries.',
    fullDescription:
      'Layanan fotografi khusus yang sepenuhnya berfokus pada dokumentasi mahar pernikahan Anda — mulai dari mahar uang, cincin, emas batangan, perhiasan, dekorasi bunga, hingga aksesoris pelengkap mahar dengan pencahayaan studio sinematik dan sentuhan editorial mewah.',
    serviceAreaLabel: 'Malang Raya (Kota Malang, Kota Batu, Kabupaten Malang)',
    image: SITE_IMAGES.maharMoney,
    imageAlt: 'Layanan Wedding Mahar Photography ACARAVIA Malang Raya',
    objectPosition: 'center center',
    highlights: [
      'Fokus eksklusif pada detail mahar (bukan liputan acara pernikahan umum)',
      'Sesi pencahayaan terarah untuk tekstur logam mulia, berlian, dan bingkai kaca',
      'Komposisi elegan, luxury, minimalis, dan romantis',
      'Seleksi warna natural serta file resolusi tinggi siap arsip & cetak',
    ],
    notes: [
      'Lokasi pemotretan dapat disesuaikan dengan kesepakatan bersama di wilayah Malang Raya.',
      'Di luar wilayah Malang Raya tersedia konfirmasi jadwal serta biaya perjalanan tambahan.',
    ],
  },
  {
    id: 'bromo-experience',
    categoryCode: 'CATEGORY 02',
    title: 'BROMO LANDSCAPE & CINEMATIC VIDEOGRAPHY',
    bookingOption: 'Bromo Cinematic Videography',
    description:
      'Capturing the extraordinary beauty of Mount Bromo through professional landscape photography and cinematic video production.',
    fullDescription:
      'Produksi fotografi panorama dan videografi sinematik di kawasan Gunung Bromo — mencakup viewpoint Penanjakan, Lautan Pasir, Gunung Batok, Kawah Bromo, Savana & Bukit Teletubbies, hingga momen sunrise dan golden hour dengan kualitas gambar tajam dan color grading bernuansa film.',
    serviceAreaLabel: 'Kawasan Wisata Gunung Bromo & Akses Malang Raya',
    image: SITE_IMAGES.bromoPenanjakan,
    imageAlt: 'Layanan Bromo Landscape dan Cinematic Videography ACARAVIA Malang Raya',
    objectPosition: 'center 48%',
    highlights: [
      'Fotografi panorama sunrise, lautan pasir, kawah, savana & langit dramatis',
      'Videografi sinematik 4K dengan pergerakan kamera stabil dan ritme penceritaan halus',
      'Perencanaan jadwal mengikuti waktu cahaya terbaik (blue hour / sunrise / golden hour)',
      'Color grading profesional dengan karakter gelap sinematik yang autentik',
    ],
    notes: [
      'Mengikuti lokasi, perizinan, dan ketentuan akses resmi kawasan wisata Taman Nasional Bromo Tengger Semeru.',
      'Ketersediaan jadwal dan penyesuaian rute/perjalanan dikonfirmasi langsung melalui admin.',
    ],
  },
];

export const SERVICE_REGION_GROUPS: ServiceRegionGroup[] = [
  {
    id: 'kota-malang',
    code: 'A',
    name: 'KOTA MALANG',
    center: [-7.9778, 112.6341],
    zoom: 12,
    radiusMeters: 4800,
    color: '#22d3ee',
    summary: 'Pusat layanan fotografi mahar dan titik konsultasi jadwal di jantung Kota Malang.',
    districts: ['Klojen', 'Blimbing', 'Lowokwaru', 'Sukun', 'Kedungkandang'],
  },
  {
    id: 'kota-batu',
    code: 'B',
    name: 'KOTA BATU',
    center: [-7.8712, 112.5273],
    zoom: 12,
    radiusMeters: 5200,
    color: '#8b5cf6',
    summary: 'Cakupan penuh Kota Batu untuk sesi fotografi mahar dengan suasana sejuk dataran tinggi.',
    districts: ['Batu', 'Junrejo', 'Bumiaji'],
  },
  {
    id: 'kabupaten-malang',
    code: 'C',
    name: 'KABUPATEN MALANG',
    center: [-8.1333, 112.5731],
    zoom: 10,
    radiusMeters: 16500,
    color: '#ec4899',
    summary: 'Menjangkau seluruh kecamatan di Kabupaten Malang termasuk akses jalur Tumpang & Poncokusumo menuju Bromo.',
    districts: [
      'Kepanjen',
      'Pakis',
      'Pakisaji',
      'Singosari',
      'Lawang',
      'Dau',
      'Karangploso',
      'Wagir',
      'Wonosari',
      'Turen',
      'Bululawang',
      'Gondanglegi',
      'Tumpang',
      'Poncokusumo',
      'Jabung',
      'Pujon',
      'Ngantang',
      'Kasembon',
      'Pagak',
      'Donomulyo',
      'Sumbermanjing Wetan',
      'Gedangan',
      'Dampit',
      'Ampelgading',
      'Tirtoyudo',
      'dan kecamatan lainnya di Kabupaten Malang',
    ],
  },
];

export const BROMO_MARKER_COORDS: [number, number] = [-7.9425, 112.953];

export const ROUTE_META: Record<string, { title: string; description: string; canonical: string }> = {
  '/': {
    title: 'ACARAVIA – Wedding Mahar Photography & Bromo Cinematic Videography Malang',
    description:
      'ACARAVIA menyediakan jasa fotografi mahar wedding dan videografi cinematic panorama Gunung Bromo untuk wilayah Malang Raya.',
    canonical: 'https://acaravia.com/',
  },
  '/services': {
    title: 'Services – Fotografi Mahar & Videografi Bromo | ACARAVIA Malang Raya',
    description:
      'Dua layanan utama ACARAVIA di Malang Raya: Wedding Mahar Photography serta Bromo Landscape & Cinematic Videography.',
    canonical: 'https://acaravia.com/services',
  },
  '/wedding-mahar': {
    title: 'Wedding Mahar Photography Malang – ACARAVIA',
    description:
      'Jasa foto mahar wedding Malang untuk mahar uang, cincin, emas, perhiasan, dekorasi bunga, dan konsep minimalis dengan pencahayaan sinematik.',
    canonical: 'https://acaravia.com/wedding-mahar',
  },
  '/bromo-experience': {
    title: 'Bromo Landscape & Cinematic Videography – ACARAVIA',
    description:
      'Fotografi landscape dan videografi cinematic Gunung Bromo: Penanjakan sunrise, Lautan Pasir, Gunung Batok, Kawah Bromo, dan Savana.',
    canonical: 'https://acaravia.com/bromo-experience',
  },
  '/service-area': {
    title: 'Service Area Malang Raya – ACARAVIA Photography & Videography',
    description:
      'Cakupan layanan ACARAVIA meliputi Kota Malang, Kota Batu, dan seluruh Kabupaten Malang serta kawasan wisata Gunung Bromo.',
    canonical: 'https://acaravia.com/service-area',
  },
  '/about': {
    title: 'About ACARAVIA – Wedding Mahar & Bromo Visual Stories',
    description:
      'Kenali filosofi visual ACARAVIA dalam mengabadikan detail mahar pernikahan dan keindahan panorama Gunung Bromo di Malang Raya.',
    canonical: 'https://acaravia.com/about',
  },
  '/booking': {
    title: 'Booking Now – Get a Quote | ACARAVIA Malang Raya',
    description:
      'Pesan jasa Wedding Mahar Photography, Bromo Landscape Photography, atau Bromo Cinematic Videography langsung via WhatsApp.',
    canonical: 'https://acaravia.com/booking',
  },
  '/contact': {
    title: 'Contact ACARAVIA – Malang Raya Photography & Videography',
    description:
      'Hubungi ACARAVIA untuk konsultasi jadwal foto mahar wedding dan videografi cinematic Gunung Bromo di Malang Raya.',
    canonical: 'https://acaravia.com/contact',
  },
};
