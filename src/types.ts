export interface Transaction {
  tanggal: string;
  jenis_kendaraan: string;
  metode_pembayaran: string;
  jumlah_kendaraan: string | number;
  tarif: string | number;
  settlement_status: string;
  tarif_dasar?: string | number;
  fee_bpd?: string | number;
  fee_jmto?: string | number;
  margin_msm?: string | number;
}

export interface User {
  username: string;
  role: 'ADMIN' | 'VIEWER';
}

export interface ProcessedTransaction extends Transaction {
  jumlah_kendaraan_num: number;
  tarif_num: number;
  tarif_dasar_num: number;
  fee_bpd_num: number;
  fee_jmto_num: number;
  margin_msm_num: number;
  total_pendapatan: number;
  total_retribusi: number;
  total_biaya_layanan: number;
  saldo_bersih: number;
}

export interface DashboardStats {
  totalRetribusi: number;
  totalBiayaLayanan: number;
  settlementSukses: number;
  settlementVoidHold: number;
  saldoBersih: number;
  vehicleCounts: {
    motor: number;
    mobil: number;
    truckBus: number;
    total: number;
  };
}
