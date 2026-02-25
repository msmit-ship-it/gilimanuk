<?php
// DEBUG MODE - Ubah ke 0 jika sudah produksi
error_reporting(E_ALL);
ini_set('display_errors', 1);

if (version_compare(PHP_VERSION, '5.4.0', '<')) {
    die("Error: Versi PHP Anda (" . PHP_VERSION . ") terlalu lama. Minimal PHP 5.4 diperlukan.");
}

session_start();
if (!file_exists('config.php')) {
    die("Error: File config.php tidak ditemukan. Pastikan semua file sudah diupload.");
}
require_once 'config.php';

// Ensure data directory exists
if (!is_dir('data')) {
    mkdir('data', 0755, true);
}
if (!is_dir('data/uploads')) {
    mkdir('data/uploads', 0755, true);
}

// Logout logic
if (isset($_GET['logout'])) {
    session_destroy();
    header("Location: index.php");
    exit;
}

// Login logic
$error = "";
if ($_SERVER['REQUEST_METHOD'] == 'POST' && isset($_POST['login'])) {
    $user = $_POST['username'];
    $pass = $_POST['password'];

    if ($user == 'MSM' && $pass == MSM_PASS) {
        $_SESSION['user'] = 'MSM';
        $_SESSION['role'] = 'ADMIN';
        $_SESSION['last_activity'] = time();
        header("Location: index.php");
        exit;
    } else if ($user == 'BPD' && $pass == BPD_PASS) {
        $_SESSION['user'] = 'BPD';
        $_SESSION['role'] = 'VIEWER';
        $_SESSION['last_activity'] = time();
        header("Location: index.php");
        exit;
    } else {
        $error = "Username atau Password salah!";
    }
}

// Session Timeout Check
if (isset($_SESSION['user'])) {
    if (time() - $_SESSION['last_activity'] > SESSION_TIMEOUT) {
        session_destroy();
        header("Location: index.php?timeout=1");
        exit;
    }
    $_SESSION['last_activity'] = time();
}

// Data Processing
$data = [];
if (file_exists(DATA_FILE)) {
    if (($handle = fopen(DATA_FILE, "r")) !== FALSE) {
        $headers = fgetcsv($handle, 1000, ",");
        if ($headers !== FALSE) {
            while (($row = fgetcsv($handle, 1000, ",")) !== FALSE) {
                if (count($headers) == count($row)) {
                    $item = array_combine($headers, $row);
                    
                    // Apply Rules
                    $jumlah = isset($item['jumlah_kendaraan']) ? (int)$item['jumlah_kendaraan'] : 0;
                    $tarif = isset($item['tarif']) ? (int)$item['tarif'] : 0;
                    $jenis = isset($item['jenis_kendaraan']) ? strtolower($item['jenis_kendaraan']) : 'motor';
                    
                    $item['tarif_dasar'] = !empty($item['tarif_dasar']) ? (int)$item['tarif_dasar'] : (isset($CONFIG_RULES['tarif_dasar'][$jenis]) ? $CONFIG_RULES['tarif_dasar'][$jenis] : 4000);
                    $item['fee_bpd'] = !empty($item['fee_bpd']) ? (int)$item['fee_bpd'] : get_fee_bpd($tarif);
                    $item['fee_jmto'] = !empty($item['fee_jmto']) ? (float)$item['fee_jmto'] : ($tarif * $CONFIG_RULES['fee_jmto_rate']);
                    $item['margin_msm'] = !empty($item['margin_msm']) ? (int)$item['margin_msm'] : $CONFIG_RULES['margin_msm'];
                    
                    $item['total_pendapatan'] = $jumlah * $tarif;
                    $item['total_retribusi'] = $jumlah * $item['tarif_dasar'];
                    $item['total_biaya_layanan'] = $jumlah * ($item['fee_bpd'] + $item['fee_jmto'] + $item['margin_msm']);
                    $item['saldo_bersih'] = $item['total_pendapatan'] - $item['total_biaya_layanan'];
                    
                    $data[] = $item;
                }
            }
        }
        fclose($handle);
    }
}

// Stats Calculation
$stats = [
    'retribusi' => 0,
    'layanan' => 0,
    'sukses' => 0,
    'void' => 0,
    'bersih' => 0,
    'motor' => 0,
    'mobil' => 0,
    'truckbus' => 0,
    'total_v' => 0
];

foreach ($data as $row) {
    if (strtolower($row['settlement_status']) == 'sukses') {
        $stats['retribusi'] += $row['total_retribusi'];
        $stats['layanan'] += $row['total_biaya_layanan'];
        $stats['sukses'] += $row['total_pendapatan'];
        $stats['bersih'] += $row['saldo_bersih'];
    } else {
        $stats['void'] += $row['total_pendapatan'];
    }
    
    $jenis = strtolower($row['jenis_kendaraan']);
    if ($jenis == 'motor') $stats['motor'] += $row['jumlah_kendaraan'];
    else if ($jenis == 'mobil') $stats['mobil'] += $row['jumlah_kendaraan'];
    else $stats['truckbus'] += $row['jumlah_kendaraan'];
    $stats['total_v'] += $row['jumlah_kendaraan'];
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MSM Parking - Gilimanuk Monitoring</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
    <style>
        body { font-family: 'Inter', sans-serif; }
    </style>
</head>
<body class="bg-slate-50 text-slate-900">

<?php if (!isset($_SESSION['user'])): ?>
    <!-- LOGIN PAGE -->
    <div class="flex items-center justify-center min-h-screen bg-slate-100">
        <div class="w-full max-w-md p-8 bg-white rounded-2xl shadow-xl border border-slate-200">
            <div class="flex flex-col items-center mb-8">
                <img src="https://msmparkinggroup.com/wp-content/uploads/2025/05/cropped-MSM-PARKING-12-Tahun.png" alt="Logo" class="h-16 mb-4">
                <h1 class="text-2xl font-bold text-slate-800">Parking Monitoring</h1>
                <p class="text-slate-500 text-sm">Pelabuhan Gilimanuk Command Center</p>
            </div>
            <form method="POST" class="space-y-6">
                <div>
                    <label class="block text-sm font-semibold text-slate-700 mb-2">Username</label>
                    <input type="text" name="username" required class="w-full px-4 py-3 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500 transition-all">
                </div>
                <div>
                    <label class="block text-sm font-semibold text-slate-700 mb-2">Password</label>
                    <input type="password" name="password" required class="w-full px-4 py-3 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500 transition-all">
                </div>
                <?php if ($error): ?><p class="text-red-500 text-sm font-medium"><?php echo $error; ?></p><?php endif; ?>
                <button type="submit" name="login" class="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg transition-all active:scale-95">LOGIN SYSTEM</button>
            </form>
        </div>
    </div>
<?php else: ?>
    <!-- DASHBOARD PAGE -->
    <header class="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div class="max-w-[1600px] mx-auto px-4 h-20 flex items-center justify-between">
            <div class="flex items-center gap-4">
                <img src="https://msmparkinggroup.com/wp-content/uploads/2025/05/cropped-MSM-PARKING-12-Tahun.png" alt="Logo" class="h-10">
                <div class="h-8 w-px bg-slate-200 mx-2 hidden md:block"></div>
                <div>
                    <h1 class="text-lg font-bold text-slate-800 leading-tight">GILIMANUK MONITORING</h1>
                    <p class="text-xs text-slate-500 font-medium uppercase tracking-wider">Command Center Dashboard</p>
                </div>
            </div>
            <div class="flex items-center gap-4">
                <?php if ($_SESSION['role'] == 'ADMIN'): ?>
                <button onclick="document.getElementById('uploadModal').classList.remove('hidden')" class="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold text-sm shadow-md">UPLOAD CSV</button>
                <?php endif; ?>
                <div class="text-right hidden sm:block">
                    <p class="text-sm font-bold text-slate-800"><?php echo $_SESSION['user']; ?></p>
                    <p class="text-[10px] font-bold text-blue-600 uppercase"><?php echo $_SESSION['role']; ?></p>
                </div>
                <a href="?logout=1" class="text-red-500 font-bold text-sm">LOGOUT</a>
            </div>
        </div>
    </header>

    <main class="max-w-[1600px] mx-auto p-6 space-y-6">
        <!-- KPI -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Total Retribusi (PAD)</p>
                <h3 class="text-2xl font-black text-slate-900"><?php echo formatIDR($stats['retribusi']); ?></h3>
            </div>
            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Biaya Layanan</p>
                <h3 class="text-2xl font-black text-slate-900"><?php echo formatIDR($stats['layanan']); ?></h3>
                <p class="text-xs text-slate-500 mt-1 font-medium">All biaya layanan+MDR</p>
            </div>
            <div class="bg-emerald-600 p-6 rounded-2xl shadow-lg text-white">
                <p class="text-[10px] font-bold text-white/70 uppercase tracking-wider mb-2">Settlement Sukses</p>
                <h3 class="text-2xl font-black"><?php echo formatIDR($stats['sukses']); ?></h3>
            </div>
            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Void / Hold</p>
                <h3 class="text-2xl font-black text-slate-900"><?php echo formatIDR($stats['void']); ?></h3>
            </div>
            <div class="bg-slate-900 p-6 rounded-2xl shadow-xl text-white">
                <p class="text-[10px] font-bold text-white/50 uppercase tracking-wider mb-2">Saldo Bersih</p>
                <h3 class="text-2xl font-black text-blue-400"><?php echo formatIDR($stats['bersih']); ?></h3>
            </div>
        </div>

        <!-- VEHICLES -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4">
                <div class="p-3 bg-blue-50 text-blue-600 rounded-full">M</div>
                <div><p class="text-xs font-bold text-slate-400 uppercase">Motor</p><h4 class="text-xl font-black"><?php echo number_format($stats['motor']); ?></h4></div>
            </div>
            <div class="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4">
                <div class="p-3 bg-blue-50 text-blue-600 rounded-full">C</div>
                <div><p class="text-xs font-bold text-slate-400 uppercase">Mobil</p><h4 class="text-xl font-black"><?php echo number_format($stats['mobil']); ?></h4></div>
            </div>
            <div class="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4">
                <div class="p-3 bg-blue-50 text-blue-600 rounded-full">T</div>
                <div><p class="text-xs font-bold text-slate-400 uppercase">Truck/Bus</p><h4 class="text-xl font-black"><?php echo number_format($stats['truckbus']); ?></h4></div>
            </div>
            <div class="bg-blue-600 p-4 rounded-xl text-white flex items-center gap-4">
                <div class="p-3 bg-white/20 rounded-full">Σ</div>
                <div><p class="text-xs font-bold text-white/70 uppercase">Total</p><h4 class="text-xl font-black"><?php echo number_format($stats['total_v']); ?></h4></div>
            </div>
        </div>

        <!-- TABLE -->
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div class="p-6 border-b border-slate-100 flex justify-between items-center">
                <h3 class="font-bold">Detail Transaksi</h3>
                <a href="download.php" class="bg-emerald-600 text-white px-4 py-2 rounded-lg font-bold text-sm">DOWNLOAD SETTLEMENT SUKSES</a>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                    <thead>
                        <tr class="bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b">
                            <th class="px-6 py-4">Tanggal</th>
                            <th class="px-6 py-4">Kendaraan</th>
                            <th class="px-6 py-4">Metode</th>
                            <th class="px-6 py-4 text-right">Jumlah</th>
                            <th class="px-6 py-4 text-right">Tarif</th>
                            <th class="px-6 py-4 text-right">Retribusi</th>
                            <th class="px-6 py-4 text-right">Layanan</th>
                            <th class="px-6 py-4 text-right">Bersih</th>
                            <th class="px-6 py-4 text-center">Status</th>
                        </tr>
                    </thead>
                    <tbody class="text-sm">
                        <?php foreach ($data as $row): ?>
                        <tr class="border-b hover:bg-slate-50">
                            <td class="px-6 py-4"><?php echo $row['tanggal']; ?></td>
                            <td class="px-6 py-4 uppercase font-bold text-xs"><?php echo $row['jenis_kendaraan']; ?></td>
                            <td class="px-6 py-4 uppercase font-bold text-xs text-blue-600"><?php echo $row['metode_pembayaran']; ?></td>
                            <td class="px-6 py-4 text-right"><?php echo $row['jumlah_kendaraan']; ?></td>
                            <td class="px-6 py-4 text-right"><?php echo formatIDR($row['tarif']); ?></td>
                            <td class="px-6 py-4 text-right font-bold text-blue-600"><?php echo formatIDR($row['total_retribusi']); ?></td>
                            <td class="px-6 py-4 text-right text-amber-600"><?php echo formatIDR($row['total_biaya_layanan']); ?></td>
                            <td class="px-6 py-4 text-right font-black"><?php echo formatIDR($row['saldo_bersih']); ?></td>
                            <td class="px-6 py-4 text-center">
                                <span class="px-2 py-1 rounded-full text-[10px] font-black uppercase <?php echo strtolower($row['settlement_status']) == 'sukses' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'; ?>">
                                    <?php echo $row['settlement_status']; ?>
                                </span>
                            </td>
                        </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        </div>
    </main>

    <!-- UPLOAD MODAL -->
    <div id="uploadModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm hidden">
        <div class="bg-white w-full max-w-md rounded-2xl shadow-2xl p-8">
            <h3 class="font-bold text-slate-800 mb-6">Upload Data Baru (CSV)</h3>
            <form action="upload.php" method="POST" enctype="multipart/form-data" class="space-y-6">
                <input type="file" name="file" accept=".csv" required class="w-full">
                <div class="flex gap-2">
                    <button type="button" onclick="document.getElementById('uploadModal').classList.add('hidden')" class="flex-1 py-2 bg-slate-100 rounded-lg font-bold">BATAL</button>
                    <button type="submit" class="flex-1 py-2 bg-blue-600 text-white rounded-lg font-bold">UPLOAD</button>
                </div>
            </form>
        </div>
    </div>
<?php endif; ?>

</body>
</html>
