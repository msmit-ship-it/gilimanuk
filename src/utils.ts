import { Transaction, ProcessedTransaction, DashboardStats } from './types';

export const DEFAULT_RULES = {
  tarif_dasar: {
    motor: 2000,
    mobil: 3000,
    truck: 4000,
    bus: 4000,
  },
  fee_jmto_rate: 0.007,
  fee_bpd: (tarif: number) => {
    if (tarif <= 2100) return 25;
    if (tarif <= 3200) return 50;
    if (tarif <= 4300) return 75;
    return 100; // fallback
  },
  margin_msm: 0,
};

export const processTransactions = (data: Transaction[]): ProcessedTransaction[] => {
  return data.map((item) => {
    const jumlah = Number(item.jumlah_kendaraan);
    const tarif = Number(item.tarif);
    const jenis = item.jenis_kendaraan.toLowerCase();

    const tarif_dasar = item.tarif_dasar !== undefined && item.tarif_dasar !== "" 
      ? Number(item.tarif_dasar) 
      : (DEFAULT_RULES.tarif_dasar[jenis as keyof typeof DEFAULT_RULES.tarif_dasar] || 4000);

    const fee_bpd = item.fee_bpd !== undefined && item.fee_bpd !== "" 
      ? Number(item.fee_bpd) 
      : DEFAULT_RULES.fee_bpd(tarif);

    const fee_jmto = item.fee_jmto !== undefined && item.fee_jmto !== "" 
      ? Number(item.fee_jmto) 
      : (tarif * DEFAULT_RULES.fee_jmto_rate);

    const margin_msm = item.margin_msm !== undefined && item.margin_msm !== "" 
      ? Number(item.margin_msm) 
      : DEFAULT_RULES.margin_msm;

    const total_pendapatan = jumlah * tarif;
    const total_retribusi = jumlah * tarif_dasar;
    const biaya_layanan_per_transaksi = fee_bpd + fee_jmto + margin_msm;
    const total_biaya_layanan = jumlah * biaya_layanan_per_transaksi;
    const saldo_bersih = total_pendapatan - total_biaya_layanan;

    return {
      ...item,
      jumlah_kendaraan_num: jumlah,
      tarif_num: tarif,
      tarif_dasar_num: tarif_dasar,
      fee_bpd_num: fee_bpd,
      fee_jmto_num: fee_jmto,
      margin_msm_num: margin_msm,
      total_pendapatan,
      total_retribusi,
      total_biaya_layanan,
      saldo_bersih,
    };
  });
};

export const calculateStats = (processed: ProcessedTransaction[]): DashboardStats => {
  const stats: DashboardStats = {
    totalRetribusi: 0,
    totalBiayaLayanan: 0,
    settlementSukses: 0,
    settlementVoidHold: 0,
    saldoBersih: 0,
    vehicleCounts: {
      motor: 0,
      mobil: 0,
      truckBus: 0,
      total: 0,
    },
  };

  processed.forEach((item) => {
    const isSukses = item.settlement_status.toLowerCase() === 'sukses';
    
    if (isSukses) {
      stats.totalRetribusi += item.total_retribusi;
      stats.totalBiayaLayanan += item.total_biaya_layanan;
      stats.settlementSukses += item.total_pendapatan;
      stats.saldoBersih += item.saldo_bersih;
    } else {
      stats.settlementVoidHold += item.total_pendapatan;
    }

    const jenis = item.jenis_kendaraan.toLowerCase();
    if (jenis === 'motor') stats.vehicleCounts.motor += item.jumlah_kendaraan_num;
    else if (jenis === 'mobil') stats.vehicleCounts.mobil += item.jumlah_kendaraan_num;
    else stats.vehicleCounts.truckBus += item.jumlah_kendaraan_num;
    
    stats.vehicleCounts.total += item.jumlah_kendaraan_num;
  });

  return stats;
};

export const formatIDR = (amount: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
};
