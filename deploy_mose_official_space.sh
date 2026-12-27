#!/usr/bin/env bash
# Script Otomatisasi Deployment Terpadu untuk mose-official.space
# Disiapkan untuk Ubuntu Server 22.04 / 24.04 LTS

set -e

DOMAIN="mose-official.space"
APP_DIR="/var/www/mose-official.space"

echo "================================================================"
echo "  MEMULAI DEPLOYMENT PRODUKSI STUDIO OS - ${DOMAIN}"
echo "================================================================"

# 1. Update paket sistem & install prasyarat
echo "[1/6] Memperbarui sistem dan menginstall dependensi dasar..."
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git nginx certbot python3-certbot-nginx python3 python3-pip python3-openpyxl sqlite3

# 2. Install Node.js v20 LTS jika belum terpasang
if ! command -v node &> /dev/null; then
    echo "[2/6] Memasang Node.js v20 LTS..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt install -y nodejs
fi

echo "Node.js Version: $(node -v)"
echo "NPM Version: $(npm -v)"

# 3. Install PM2 Process Manager Global
echo "[3/6] Memasang PM2 Process Manager..."
sudo npm install -g pm2

# 4. Install dependensi proyek & Seeding Database Master
echo "[4/6] Mengunduh dependensi Node.js & Seeding SQLite Database..."
npm install --production

if [ -f "server/seed_excel.py" ]; then
    python3 server/seed_excel.py
fi

# 5. Konfigurasi Nginx Web Server untuk mose-official.space
echo "[5/6] Mengonfigurasi Nginx untuk ${DOMAIN}..."
if [ -f "deploy/mose-official.space.conf" ]; then
    sudo cp deploy/mose-official.space.conf /etc/nginx/sites-available/${DOMAIN}.conf
    sudo ln -sf /etc/nginx/sites-available/${DOMAIN}.conf /etc/nginx/sites-enabled/
    sudo rm -f /etc/nginx/sites-enabled/default
    sudo nginx -t
    sudo systemctl reload nginx
fi

# 6. Menjalankan Server via PM2
echo "[6/6] Menjalankan server aplikasi di background via PM2..."
pm2 start ecosystem.config.js
pm2 save
pm2 startup systemd -u $USER --hp $HOME || true

echo "================================================================"
echo "  ✓ DEPLOYMENT LOKAL / SERVER BERHASIL!"
echo "  Aplikasi aktif di port 3000 dan di-proxy oleh Nginx untuk domain:"
echo "  https://${DOMAIN}"
echo ""
echo "  Untuk mengaktifkan SSL HTTPS gratis Let's Encrypt:"
echo "  sudo certbot --nginx -d ${DOMAIN} -d www.${DOMAIN}"
echo "================================================================"
