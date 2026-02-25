<?php
/**
 * CONFIGURATION FILE - MSM PARKING DASHBOARD
 * Edit fee rules and passwords here.
 */

// AUTHENTICATION
define('MSM_PASS', '321');
define('BPD_PASS', '321');

// SESSION TIMEOUT (Seconds)
define('SESSION_TIMEOUT', 3600); 

// DATA PATHS
define('DATA_FILE', 'data/current.csv');
define('UPLOAD_DIR', 'data/uploads/');

// DEFAULT CALCULATION RULES (Audit Ready)
$CONFIG_RULES = array(
    'tarif_dasar' => array(
        'motor' => 2000,
        'mobil' => 3000,
        'truck' => 4000,
        'bus'   => 4000
    ),
    'fee_jmto_rate' => 0.007, // 0.7%
    'margin_msm' => 0
);

// BPD Fee Logic
function get_fee_bpd($tarif) {
    if ($tarif <= 2100) return 25;
    if ($tarif <= 3200) return 50;
    if ($tarif <= 4300) return 75;
    return 100;
}

// UTILS
function formatIDR($amount) {
    return 'Rp ' . number_format($amount, 0, ',', '.');
}

