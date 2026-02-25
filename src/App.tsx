import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Upload, 
  Download, 
  LogOut, 
  TrendingUp, 
  CreditCard, 
  Truck, 
  Car, 
  Bike, 
  Maximize, 
  Clock, 
  Search,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Clock3
} from 'lucide-react';
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  BarElement, 
  Title, 
  Tooltip, 
  Legend, 
  ArcElement,
  PointElement,
  LineElement
} from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { User, ProcessedTransaction, DashboardStats } from './types';
import { processTransactions, calculateStats, formatIDR } from './utils';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
);

const MSM_LOGO = "https://msmparkinggroup.com/wp-content/uploads/2025/05/cropped-MSM-PARKING-12-Tahun.png";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  
  const [data, setData] = useState<ProcessedTransaction[]>([]);
  const [lastUpdate, setLastUpdate] = useState<string | null>(null);
  const [refreshInterval, setRefreshInterval] = useState(30);
  const [isFullScreen, setIsFullScreen] = useState(false);
  
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (user) {
      fetchData();
      const interval = setInterval(fetchData, refreshInterval * 1000);
      return () => clearInterval(interval);
    }
  }, [user, refreshInterval]);

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/me');
      const d = await res.json();
      if (d.user) setUser(d.user);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const d = await res.json();
      if (res.ok) {
        setUser(d.user);
      } else {
        setLoginError(d.error || 'Login failed');
      }
    } catch (e) {
      setLoginError('Server error');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' });
    setUser(null);
  };

  const fetchData = async () => {
    try {
      const res = await fetch('/api/data');
      const d = await res.json();
      if (res.ok) {
        const processed = processTransactions(d.data);
        setData(processed);
        setLastUpdate(d.lastUpdate);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        setUploadModalOpen(false);
        fetchData();
      } else {
        alert('Upload failed');
      }
    } catch (e) {
      alert('Upload error');
    } finally {
      setUploading(false);
    }
  };

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullScreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullScreen(false);
      }
    }
  };

  const stats = useMemo(() => calculateStats(data), [data]);

  const filteredData = useMemo(() => {
    return data.filter(item => 
      item.tanggal.includes(searchTerm) ||
      item.jenis_kendaraan.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.metode_pembayaran.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.settlement_status.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [data, searchTerm]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  // Chart Data
  const barChartData = useMemo(() => {
    const labels = [...new Set(data.map(d => d.tanggal))].sort();
    return {
      labels,
      datasets: [
        {
          label: 'Retribusi (PAD)',
          data: labels.map(l => data.filter(d => d.tanggal === l && d.settlement_status.toLowerCase() === 'sukses').reduce((acc, curr) => acc + curr.total_retribusi, 0)),
          backgroundColor: '#3b82f6',
        },
        {
          label: 'Biaya Layanan',
          data: labels.map(l => data.filter(d => d.tanggal === l && d.settlement_status.toLowerCase() === 'sukses').reduce((acc, curr) => acc + curr.total_biaya_layanan, 0)),
          backgroundColor: '#f59e0b',
        }
      ]
    };
  }, [data]);

  const pieChartData = useMemo(() => {
    const methods = ['emoney', 'flazz', 'tapcash', 'brizzi'];
    return {
      labels: methods.map(m => m.toUpperCase()),
      datasets: [{
        data: methods.map(m => data.filter(d => d.metode_pembayaran.toLowerCase() === m).reduce((acc, curr) => acc + curr.jumlah_kendaraan_num, 0)),
        backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'],
      }]
    };
  }, [data]);

  if (loading) return <div className="flex items-center justify-center h-screen bg-slate-50">Loading...</div>;

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-100 font-sans">
        <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-xl border border-slate-200">
          <div className="flex flex-col items-center mb-8">
            <img src={MSM_LOGO} alt="MSM Logo" className="h-16 mb-4" />
            <h1 className="text-2xl font-bold text-slate-800">Parking Monitoring</h1>
            <p className="text-slate-500 text-sm">Pelabuhan Gilimanuk Command Center</p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Username</label>
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                placeholder="Enter username"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Password</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                placeholder="Enter password"
                required
              />
            </div>
            {loginError && <p className="text-red-500 text-sm font-medium">{loginError}</p>}
            <button 
              type="submit"
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-200 transition-all transform active:scale-95"
            >
              LOGIN SYSTEM
            </button>
          </form>
          
          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-400 uppercase tracking-widest font-bold">Audit Ready • Secure • Real-time</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-[1600px] mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src={MSM_LOGO} alt="MSM Logo" className="h-10" />
            <div className="h-8 w-px bg-slate-200 mx-2 hidden md:block"></div>
            <div>
              <h1 className="text-lg font-bold text-slate-800 leading-tight">GILIMANUK MONITORING</h1>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Command Center Dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full text-xs font-bold text-slate-600">
              <Clock className="w-3.5 h-3.5" />
              UPDATE: {lastUpdate ? format(new Date(lastUpdate), 'HH:mm:ss', { locale: id }) : '--:--:--'}
            </div>
            
            <button 
              onClick={toggleFullScreen}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-600"
              title="Full Screen"
            >
              <Maximize className="w-5 h-5" />
            </button>

            {user.role === 'ADMIN' && (
              <button 
                onClick={() => setUploadModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-sm transition-all shadow-md shadow-blue-100"
              >
                <Upload className="w-4 h-4" />
                UPLOAD CSV
              </button>
            )}

            <div className="h-6 w-px bg-slate-200 mx-1"></div>

            <div className="flex items-center gap-3 pl-2">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-slate-800">{user.username}</p>
                <p className="text-[10px] font-bold text-blue-600 uppercase tracking-tighter">{user.role}</p>
              </div>
              <button 
                onClick={handleLogout}
                className="p-2 hover:bg-red-50 text-red-500 rounded-lg transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto p-4 lg:p-6 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                <TrendingUp className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Retribusi (PAD)</span>
            </div>
            <h3 className="text-2xl font-black text-slate-900">{formatIDR(stats.totalRetribusi)}</h3>
            <p className="text-xs text-slate-500 mt-1 font-medium">Total Pendapatan Daerah</p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                <CreditCard className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Biaya Layanan</span>
            </div>
            <h3 className="text-2xl font-black text-slate-900">{formatIDR(stats.totalBiaya_layanan || stats.totalBiayaLayanan)}</h3>
            <p className="text-xs text-slate-500 mt-1 font-medium">All biaya layanan+MDR</p>
          </div>

          <div className="bg-emerald-600 p-6 rounded-2xl shadow-lg shadow-emerald-100 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-white/20 rounded-lg">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold text-white/70 uppercase tracking-wider">Settlement Sukses</span>
            </div>
            <h3 className="text-2xl font-black">{formatIDR(stats.settlementSukses)}</h3>
            <p className="text-xs text-white/80 mt-1 font-medium">Dana Siap Transfer</p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                <AlertCircle className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Void / Hold</span>
            </div>
            <h3 className="text-2xl font-black text-slate-900">{formatIDR(stats.settlementVoidHold)}</h3>
            <p className="text-xs text-slate-500 mt-1 font-medium">Transaksi Bermasalah</p>
          </div>

          <div className="bg-slate-900 p-6 rounded-2xl shadow-xl text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-white/10 rounded-lg">
                <TrendingUp className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold text-white/50 uppercase tracking-wider">Saldo Bersih</span>
            </div>
            <h3 className="text-2xl font-black text-blue-400">{formatIDR(stats.saldoBersih)}</h3>
            <p className="text-xs text-white/60 mt-1 font-medium">Setelah Biaya Layanan</p>
          </div>
        </div>

        {/* Vehicle Counters */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white px-6 py-4 rounded-xl border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-full">
              <Bike className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase">Motor</p>
              <h4 className="text-xl font-black text-slate-800">{stats.vehicleCounts.motor.toLocaleString()}</h4>
            </div>
          </div>
          <div className="bg-white px-6 py-4 rounded-xl border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-full">
              <Car className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase">Mobil</p>
              <h4 className="text-xl font-black text-slate-800">{stats.vehicleCounts.mobil.toLocaleString()}</h4>
            </div>
          </div>
          <div className="bg-white px-6 py-4 rounded-xl border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-full">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase">Bus / Truck</p>
              <h4 className="text-xl font-black text-slate-800">{stats.vehicleCounts.truckBus.toLocaleString()}</h4>
            </div>
          </div>
          <div className="bg-blue-600 px-6 py-4 rounded-xl flex items-center gap-4 text-white">
            <div className="p-3 bg-white/20 rounded-full">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-white/70 uppercase">Total Kendaraan</p>
              <h4 className="text-xl font-black">{stats.vehicleCounts.total.toLocaleString()}</h4>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                Trend Pendapatan & Retribusi
              </h3>
              <div className="flex gap-2">
                <button className="px-3 py-1 text-[10px] font-bold bg-slate-100 text-slate-600 rounded-md uppercase">Harian</button>
                <button className="px-3 py-1 text-[10px] font-bold text-slate-400 rounded-md uppercase">Mingguan</button>
              </div>
            </div>
            <div className="h-[300px]">
              <Bar 
                data={barChartData} 
                options={{ 
                  responsive: true, 
                  maintainAspectRatio: false,
                  scales: {
                    y: { beginAtZero: true, grid: { color: '#f1f5f9' } },
                    x: { grid: { display: false } }
                  },
                  plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { weight: 'bold', size: 10 } } } }
                }} 
              />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-blue-600" />
              Metode Pembayaran
            </h3>
            <div className="h-[250px] flex items-center justify-center">
              <Pie 
                data={pieChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { weight: 'bold', size: 10 } } } }
                }}
              />
            </div>
            <div className="mt-6 grid grid-cols-2 gap-2">
              {['EMoney', 'Flazz', 'TapCash', 'Brizzi'].map((m, i) => (
                <div key={m} className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg">
                  <div className={`w-2 h-2 rounded-full ${['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500'][i]}`}></div>
                  <span className="text-[10px] font-bold text-slate-600 uppercase">{m}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <h3 className="font-bold text-slate-800">Detail Transaksi</h3>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Cari transaksi..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all w-64"
                />
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <a 
                href="/api/download/settlement"
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-sm transition-all shadow-md shadow-emerald-100"
              >
                <FileSpreadsheet className="w-4 h-4" />
                DOWNLOAD SETTLEMENT SUKSES
              </a>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-100">
                  <th className="px-6 py-4">Tanggal</th>
                  <th className="px-6 py-4">Kendaraan</th>
                  <th className="px-6 py-4">Metode</th>
                  <th className="px-6 py-4 text-right">Jumlah</th>
                  <th className="px-6 py-4 text-right">Tarif</th>
                  <th className="px-6 py-4 text-right">Retribusi</th>
                  <th className="px-6 py-4 text-right">Layanan</th>
                  <th className="px-6 py-4 text-right">Bersih</th>
                  <th className="px-6 py-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {paginatedData.map((row, idx) => (
                  <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-600">{row.tanggal}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-slate-100 rounded text-[10px] font-bold uppercase text-slate-600">
                        {row.jenis_kendaraan}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-blue-50 rounded text-[10px] font-bold uppercase text-blue-600">
                        {row.metode_pembayaran}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-bold">{row.jumlah_kendaraan_num}</td>
                    <td className="px-6 py-4 text-right font-medium">{formatIDR(row.tarif_num)}</td>
                    <td className="px-6 py-4 text-right font-bold text-blue-600">{formatIDR(row.total_retribusi)}</td>
                    <td className="px-6 py-4 text-right font-medium text-amber-600">{formatIDR(row.total_biaya_layanan)}</td>
                    <td className="px-6 py-4 text-right font-black text-slate-900">{formatIDR(row.saldo_bersih)}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${
                        row.settlement_status.toLowerCase() === 'sukses' ? 'bg-emerald-100 text-emerald-700' :
                        row.settlement_status.toLowerCase() === 'void' ? 'bg-rose-100 text-rose-700' :
                        'bg-amber-100 text-amber-700'
                      }`}>
                        {row.settlement_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500 uppercase">
              Menampilkan {paginatedData.length} dari {filteredData.length} transaksi
            </p>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold px-3">Halaman {currentPage} dari {totalPages || 1}</span>
              <button 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages || totalPages === 0}
                className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Upload Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">Upload Data Baru (CSV)</h3>
              <button onClick={() => setUploadModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <LogOut className="w-5 h-5 rotate-180" />
              </button>
            </div>
            <div className="p-8">
              <div className="border-2 border-dashed border-slate-200 rounded-2xl p-10 flex flex-col items-center justify-center text-center hover:border-blue-400 transition-colors cursor-pointer relative">
                <input 
                  type="file" 
                  accept=".csv" 
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <div className="p-4 bg-blue-50 text-blue-600 rounded-full mb-4">
                  <Upload className="w-8 h-8" />
                </div>
                <p className="text-sm font-bold text-slate-700">Klik atau seret file CSV ke sini</p>
                <p className="text-xs text-slate-400 mt-2 uppercase tracking-widest font-bold">Format: .csv (Max 10MB)</p>
              </div>
              
              {uploading && (
                <div className="mt-6 flex items-center gap-3 text-blue-600">
                  <Clock3 className="w-5 h-5 animate-spin" />
                  <span className="text-sm font-bold">Sedang memproses data...</span>
                </div>
              )}

              <div className="mt-8 p-4 bg-amber-50 rounded-xl border border-amber-100">
                <h4 className="text-xs font-black text-amber-800 uppercase mb-2 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Perhatian
                </h4>
                <p className="text-[10px] text-amber-700 leading-relaxed font-medium">
                  Mengupload file baru akan menggantikan data aktif saat ini. Pastikan format kolom sesuai dengan template audit MSM Parking.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="max-w-[1600px] mx-auto p-6 text-center">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
          © 2026 MSM PARKING GROUP • EKOSISTEM PEMBAYARAN NON-TUNAI PELABUHAN GILIMANUK • BPD BALI
        </p>
      </footer>
    </div>
  );
}
