import { RecapDashboard } from "@/components/recap-dashboard";

export default function RekapPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-text-primary">
          Rekap klasifikasi
        </h1>
        <p className="max-w-2xl text-sm text-text-secondary">
          Ringkasan distribusi kategori, komposisi per aplikasi, sebaran tingkat keyakinan, dan riwayat hasil prediksi sesi ini.
        </p>
      </div>

      <RecapDashboard />
    </div>
  );
}
