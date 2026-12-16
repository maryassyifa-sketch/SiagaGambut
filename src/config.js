export const STUDENT_META = {
  appName: 'SiagaGambut',
  subtitle: 'Sistem Pantau & Peringatan Dini Lahan Gambut · Sabangau, Kalimantan Tengah',
  course: 'Sistem Informasi Kehutanan',
  nim: 'H243600300',
  concept: 'Konsep Digit 0',
  deadline: '18 Desember 2026',
  location: 'Sabangau, Kalimantan Tengah',
};

export const RAIN_FACTOR = 144;
export const SAFE_WATER_TABLE = -0.4;
export const MIN_UPLOAD_ROWS = 30;

export const RISK_THRESHOLDS = {
  RENDAH_MIN: -0.4,
  SEDANG_MIN: -0.7,
  TINGGI_MIN: -1.0,
};

export const ADDITIONAL_RULE = {
  SOIL_MOISTURE_MAX: 45,
  RAIN_7D_MAX_MM: 5,
  RAIN_WINDOW_DAYS: 7,
};

export const EVAL_CONFIG = {
  MASK_RATIO: 0.1,
  TRIALS: 30,
  SEED: 20261218,
};

export const FORECAST_CONFIG = {
  HORIZON: 4,
  HOLT_ALPHA: 0.6,
  HOLT_BETA: 0.2,
  HOLT_PHI: 0.5,
  REGRESSION_WINDOWS: [14, 7],
  MIN_BACKTEST_START: 20,
};

export const PFVI_CONFIG = {
  R0: 3000,
  RAIN_THRESHOLD_MM: 5.1,
  MIN_VALUE: 0,
  MAX_VALUE: 300,
  SM_REF: 40,
  SM_SPAN: 30,
  THRESHOLDS: {
    RENDAH_MAX: 75,
    SEDANG_MAX: 150,
    TINGGI_MAX: 225,
  },
};

export const VARIABLES = [
  {
    key: 'waterTable',
    label: 'Muka Air Tanah',
    shortLabel: 'WT',
    unit: 'm',
    decimals: 2,
    evalDecimals: 4,
    clampMin: -Infinity,
    allowMape: true,
    color: '#6B3A1E',
  },
  {
    key: 'soilMoisture',
    label: 'Kelembapan Tanah',
    shortLabel: 'SM',
    unit: '%',
    decimals: 1,
    evalDecimals: 2,
    clampMin: 0,
    allowMape: true,
    color: '#1F5C4A',
  },
  {
    key: 'rainfall',
    label: 'Curah Hujan',
    shortLabel: 'Rf',
    unit: 'nilai mentah',
    displayUnit: 'mm',
    decimals: 2,
    evalDecimals: 4,
    clampMin: 0,
    allowMape: false,
    color: '#2B6CB0',
  },
  {
    key: 'temperature',
    label: 'Suhu Udara',
    shortLabel: 'T',
    unit: '°C',
    decimals: 1,
    evalDecimals: 2,
    clampMin: -Infinity,
    allowMape: true,
    color: '#C05621',
  },
];

export const RISK_CLASSES = [
  {
    level: 0,
    id: 'rendah',
    label: 'Rendah',
    severityTag: 'Kondisi Relatif Aman · Patroli Rutin',
    color: '#2E7D32',
    textColor: '#FFFFFF',
    softBg: '#E6F4EA',
    softText: '#1B5E20',
    thresholdText: 'WT ≥ −0,4 m',
    recommendation: 'Patroli rutin dan catat muka air.',
    actions: [
      'Lakukan patroli rutin di jalur pengamatan gambut',
      'Catat tinggi muka air tanah harian pada log lapangan',
      'Pastikan kondisi sekat kanal (canal blocking) tetap utuh',
    ],
  },
  {
    level: 1,
    id: 'sedang',
    label: 'Sedang',
    severityTag: 'Waspada · Pemantauan Harian',
    color: '#F2C14E',
    textColor: '#17231F',
    softBg: '#FEF7E0',
    softText: '#6A4D00',
    thresholdText: '−0,7 m ≤ WT < −0,4 m',
    recommendation: 'Periksa sekat kanal dan pantau tiap hari.',
    actions: [
      'Periksa kondisi sekat kanal (canal blocking) di titik rawan',
      'Pantau penurunan muka air tanah dan kelembapan tiap hari',
      'Ingatkan warga sekitar agar tidak membakar saat membuka lahan',
      'Periksa kesiapan peralatan pemantauan dan komunikasi lapangan',
    ],
  },
  {
    level: 2,
    id: 'tinggi',
    label: 'Tinggi',
    severityTag: 'Siaga Tinggi · Pembasahan & Patroli Ekstra',
    color: '#E8710A',
    textColor: '#17231F',
    softBg: '#FFF0E0',
    softText: '#7C3500',
    thresholdText: '−1,0 m ≤ WT < −0,7 m',
    recommendation: 'Tambah patroli, lakukan pembasahan di titik kering, siapkan pompa.',
    actions: [
      'Tambah frekuensi patroli terpadu di blok gambut kering',
      'Lakukan pembasahan lahan pada titik-titik gambut yang mengering',
      'Siapkan pompa air, selang, dan sumber air cadangan di lapangan',
      'Periksa ulang sekat kanal untuk menahan aliran air keluar',
      'Laporkan tren penurunan muka air ke koordinator regu',
    ],
  },
  {
    level: 3,
    id: 'ekstrem',
    label: 'Ekstrem',
    severityTag: 'Kondisi Sangat Kering · Tindakan Segera',
    color: '#B3261E',
    textColor: '#FFFFFF',
    softBg: '#FCE8E6',
    softText: '#8C1D18',
    thresholdText: 'WT < −1,0 m',
    recommendation: 'Siagakan regu pemadam, lapor ke pengelola/BPBD, hentikan aktivitas berapi.',
    actions: [
      'Siagakan regu pemadam kebakaran dan patroli darurat penuh',
      'Laporkan kondisi kritis segera ke pengelola kawasan / BPBD',
      'Hentikan seluruh aktivitas yang berpotensi memicu api di kawasan',
      'Aktifkan pompa air dan pembasahan intensif pada zona paling kering',
      'Periksa sekat kanal (canal blocking) agar tidak ada kebocoran',
    ],
  },
];
