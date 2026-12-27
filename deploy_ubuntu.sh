#!/usr/bin/env bash
# Script Otomatisasi Deployment pada Ubuntu Server 20.04 / 22.04 / 24.04 LTS
set -e

echo "================================================================"
echo "  MEMULAI DEPLOYMENT STUDIO PRODUKSI SIARAN TERPADU DI UBUNTU"
echo "================================================================"

# 1. Update paket sistem
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git nginx python3 python3-pip python3-openpyxl sqlite3

# 2. Install Node.js v20 LTS jika belum terpasang
if ! command -v node &> /dev/null; then
    echo "[1/5] Memasang Node.js v20 LTS..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt install -y nodejs
fi

echo "Node.js Version: $(node -v)"
echo "NPM Version: $(npm -v)"

# 3. Install PM2 Global
echo "[2/5] Memasang PM2 Process Manager..."
sudo npm install -g pm2

# 4. Install dependensi proyek
echo "[3/5] Mengunduh dependensi Node.js..."
npm install --production

# 5. Eksekusi Seeding Database dari Master Excel
echo "[4/5] Memparsing 5,908 Data Master Excel ke SQLite..."
python3 server/seed_excel.py

# 6. Jalankan Server via PM2
echo "[5/5] Menjalankan server aplikasi di background..."
pm2 start ecosystem.config.js
pm2 save
pm2 startup systemd -u $USER --hp $HOME || true

echo "================================================================"
echo "  ✓ DEPLOYMENT SUKSES! APLIKASI TELAH BERJALAN DI PORT 3000"
echo "  Buka browser dan akses http://<IP-SERVER-UBUNTU>:3000"
echo "================================================================"
