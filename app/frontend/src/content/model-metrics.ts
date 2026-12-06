import type { Label } from "@/lib/labels";

export interface ModelComparisonRow {
  model: string;
  approach: string;
  accuracyTest: string;
  f1Test: string;
  f1Val: string;
  f1Manual: string;
  size: string;
  msPerReview: string;
  activeInApp?: boolean;
}

export interface LabelF1Row {
  label: Label;
  f1Test: string;
}

export interface OnnxVerificationRow {
  engine: string;
  agreementPct: string;
  maxProbDiff: string;
  accuracy: string;
  f1Macro: string;
  sizeMb: string;
  ms2Threads: string;
  ms1Thread: string;
  status: string;
}

export interface TeamMember {
  name: string;
  nim: string;
}

export const DATASET_STATS = {
  totalCleanReviews: "27.261",
  trainCount: "18.901",
  valCount: "2.708",
  testCount: "5.652",
  manualTestCount: "260",
  apps: ["DANA", "GoPay", "OVO", "ShopeePay"] as const,
} as const;

export const MODEL_COMPARISON_ROWS: readonly ModelComparisonRow[] = [
  {
    model: "Linear SVM + TF-IDF kata",
    approach: "Part 1: ML klasik",
    accuracyTest: "0,9356",
    f1Test: "0,9317",
    f1Val: "0,9396",
    f1Manual: "0,9059",
    size: "2,0 MB",
    msPerReview: "0,98 ms",
  },
  {
    model: "BiLSTM + FastText",
    approach: "Part 2: Deep learning",
    accuracyTest: "0,9282",
    f1Test: "0,9225",
    f1Val: "0,9332",
    f1Manual: "0,9125",
    size: "2,5 MB",
    msPerReview: "1,96 ms",
  },
  {
    model: "IndoBERTweet base",
    approach: "Part 2: Transformer",
    accuracyTest: "0,9448",
    f1Test: "0,9378",
    f1Val: "0,9489",
    f1Manual: "0,9360",
    size: "443 MB",
    msPerReview: "81,6 ms",
    activeInApp: true,
  },
  {
    model: "IndoBERT base p1",
    approach: "Part 2: Transformer",
    accuracyTest: "0,9466",
    f1Test: "0,9411",
    f1Val: "0,9468",
    f1Manual: "0,9403",
    size: "-",
    msPerReview: "-",
  },
];

export const INDOBERTWEET_PER_LABEL_F1: readonly LabelF1Row[] = [
  { label: "Permintaan Fitur", f1Test: "0,9529" },
  { label: "Bug Aplikasi", f1Test: "0,9584" },
  { label: "Desain Antarmuka", f1Test: "0,9236" },
  { label: "Performa Aplikasi", f1Test: "0,9007" },
  { label: "Keamanan Aplikasi", f1Test: "0,9533" },
];

export const ONNX_VERIFICATION_ROWS: readonly OnnxVerificationRow[] = [
  {
    engine: "PyTorch fp32 (acuan)",
    agreementPct: "100,0%",
    maxProbDiff: "0,00000",
    accuracy: "0,945",
    f1Macro: "0,9380",
    sizeMb: "421,78 MB",
    ms2Threads: "36,16 ms",
    ms1Thread: "62,68 ms",
    status: "Acuan",
  },
  {
    engine: "ONNX fp32",
    agreementPct: "100,0%",
    maxProbDiff: "0,00001",
    accuracy: "0,945",
    f1Macro: "0,9380",
    sizeMb: "421,96 MB",
    ms2Threads: "30,41 ms",
    ms1Thread: "52,95 ms",
    status: "Lulus",
  },
  {
    engine: "ONNX int8 (dipakai API)",
    agreementPct: "99,1%",
    maxProbDiff: "0,49473",
    accuracy: "0,949",
    f1Macro: "0,9491",
    sizeMb: "187,51 MB",
    ms2Threads: "17,69 ms",
    ms1Thread: "29,65 ms",
    status: "Lulus",
  },
];

export const MODEL_LIMITATIONS: readonly string[] = [
  "Dataset dan model bersifat single-label (satu ulasan diklasifikasikan ke satu kategori utama).",
  "Bug Aplikasi dan Performa Aplikasi paling sering tertukar (70-73 persen dari seluruh kesalahan ketiga model pembanding); karena itu antarmuka menampilkan label kedua bila probabilitas peringkat kedua minimal 30 persen.",
  "Data latih hanya mencakup ulasan aplikasi e-wallet berbahasa Indonesia di Google Play (DANA, GoPay, OVO, ShopeePay).",
  "Tingkat keyakinan tinggi dari model tidak selalu menjamin prediksi benar, terutama pada ulasan singkat, sarkasme, atau topik campuran.",
];

// Lengkapi NIM masing-masing anggota sebelum pengumpulan final.
export const TEAM_MEMBERS: readonly TeamMember[] = [
  { name: "Muhammad Zhafran Dzaky", nim: "Diisi tim" },
  { name: "Lufiana", nim: "Diisi tim" },
  { name: "Muh. Farhan Ramadhan", nim: "Diisi tim" },
];

export const BACKEND_PUBLIC_URL = "https://app-feedback-api.onrender.com";
