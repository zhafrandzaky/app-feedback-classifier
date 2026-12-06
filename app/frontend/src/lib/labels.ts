import {
  Bug,
  Gauge,
  LayoutDashboard,
  Lightbulb,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

export const LABELS = [
  "Permintaan Fitur",
  "Bug Aplikasi",
  "Desain Antarmuka",
  "Performa Aplikasi",
  "Keamanan Aplikasi",
] as const;

export type Label = (typeof LABELS)[number];

export interface LabelMeta {
  icon: LucideIcon;
  colorVar: string;
  fgVar: string;
  softVar: string;
  description: string;
}

export const LABEL_META: Record<Label, LabelMeta> = {
  "Permintaan Fitur": {
    icon: Lightbulb,
    colorVar: "var(--label-fitur)",
    fgVar: "var(--label-fitur-fg)",
    softVar: "var(--label-fitur-soft)",
    description:
      "Pengguna mengusulkan sesuatu yang belum ada: fitur, menu, opsi, metode pembayaran, atau integrasi.",
  },
  "Bug Aplikasi": {
    icon: Bug,
    colorVar: "var(--label-bug)",
    fgVar: "var(--label-bug-fg)",
    softVar: "var(--label-bug-soft)",
    description:
      "Fungsi yang seharusnya berjalan ternyata tidak berjalan: error, crash, keluar sendiri, gagal proses, atau transaksi tertunda.",
  },
  "Desain Antarmuka": {
    icon: LayoutDashboard,
    colorVar: "var(--label-desain)",
    fgVar: "var(--label-desain-fg)",
    softVar: "var(--label-desain-soft)",
    description:
      "Tampilan dan pengalaman penggunaan: tata letak, warna, ukuran huruf, ikon, tombol, navigasi, dan kemudahan dipahami.",
  },
  "Performa Aplikasi": {
    icon: Gauge,
    colorVar: "var(--label-performa)",
    fgVar: "var(--label-performa-fg)",
    softVar: "var(--label-performa-soft)",
    description:
      "Kecepatan dan efisiensi aplikasi saat berjalan: lambat, lemot, lag, hang, loading lama, boros baterai, atau server sibuk.",
  },
  "Keamanan Aplikasi": {
    icon: ShieldCheck,
    colorVar: "var(--label-keamanan)",
    fgVar: "var(--label-keamanan-fg)",
    softVar: "var(--label-keamanan-soft)",
    description:
      "Keamanan akun dan data pengguna: akun diretas atau dibobol, saldo hilang tanpa transaksi, penipuan, OTP, PIN, dan privasi data.",
  },
};

export function isOfficialLabel(value: string): value is Label {
  return (LABELS as readonly string[]).includes(value);
}
