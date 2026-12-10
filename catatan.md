# CATATAN.MD — Panduan Infrastruktur & Deployment Server (WEBSITE DOSMAN)

Panduan operasional dan akses server production untuk **Website Resmi SMAN 1 Gianyar (DOSMAN)**.

---

## 🆕 Server Production Baru: Proxmox LXC CT 115 (`website-dosman`)

Container LXC terisolasi khusus untuk **Website DOSMAN** (Next.js Full-Stack + Prisma ORM + MariaDB) di node Proxmox `sman1gianyar` (`100.102.109.39`).

| Parameter | Nilai Konfigurasi | Keterangan |
| :--- | :--- | :--- |
| **Container ID** | `115` | Proxmox LXC (`unprivileged=1`, `nesting=1,keyctl=1`, `onboot=1`) |
| **Hostname** | `website-dosman` | Ubuntu 24.04 LTS (Noble) |
| **Resource** | `2 vCPU`, `3 GB RAM`, `1 GB Swap`, `50 GB Disk` | Storage `local-lvm` |
| **IP LAN** | `192.168.50.249/24` | Bridge `vmbr0`, Gateway `192.168.50.1`, DNS `8.8.8.8 1.1.1.1` |
| **URL Akses Publik** | `https://sman1-gianyar.sch.id` | Reverse Proxy HTTPS di VM `192.168.50.253` → `192.168.50.249:80` (SSL Let's Encrypt auto-renew; backup sementara: `http://36.93.15.146:8115`) |
| **URL Admin CMS** | `https://sman1-gianyar.sch.id/admin` | Akun superadmin aktif: `daput` (password dikelola langsung di database server) |
| **Reverse Proxy & SSL** | `/www/server/panel/vhost/nginx/sman1-gianyar.sch.id.conf` (VM `192.168.50.253`) | Redirect `http://` & `www.` → `https://sman1-gianyar.sch.id`, deploy hook `/etc/letsencrypt/renewal-hooks/deploy/reload-aapanel-nginx.sh` |
| **Tailscale** | `tailscaled` aktif (menunggu login `tailscale up`) | `/dev/net/tun` sudah dipassthrough |
| **SSH Username** | `dosman` | User non-root dengan hak `sudo` |
| **SSH Host Key Fingerprint** | `SHA256:HzYXmk4tiNIlXomfkbKvN117woxNx7bmRUnqTV1rENY` | Ed25519 host key CT 115 |
| **Path Aplikasi** | `/home/dosman/apps/website-dosman` | Direktori aplikasi Next.js |
| **Path Upload Media** | `/home/dosman/uploads/website-dosman` | Dilayani Nginx via `/uploads/` (terpisah dari repo/build) |
| **Stack Runtime** | Node.js `v22.23.5` LTS, `npm 10.9.9`, `PM2 7.1.4` | Auto-start PM2 systemd untuk user `dosman` |
| **Database** | MariaDB (`127.0.0.1:3306`), DB: `website_dosman` | User `dosman_web`; `DATABASE_URL` tersimpan aman di `/home/dosman/.env.db` (`chmod 600`) |
| **Web Server** | Nginx (`/etc/nginx/sites-available/website-dosman`) | Reverse proxy port `80` → `127.0.0.1:3000`, `client_max_body_size 50M` |
| **Git Repository** | `https://github.com/DosmanGianyar/WebDosman.git` | Branch `main` — semua update server di-pull dari repo ini |
| **Skrip Deploy CT 115** | `/home/dosman/deploy.sh` | Otomatis `git pull`, `npm install`, `prisma generate/db push`, `npm run build`, & `pm2 reload` |

## Alur Rutin GitHub dan Deploy (Windows)

Push GitHub dan deploy server adalah dua langkah berbeda:

1. **Push** mengirim commit dari komputer ke GitHub.
2. **Deploy** menjalankan skrip di CT 115; skrip mengambil commit terbaru dari GitHub dan membangun ulang website.

### Setup GitHub satu kali per komputer

GitHub CLI (`gh`) digunakan untuk login via browser/email, jadi tidak perlu mengingat atau menyimpan password GitHub:

```powershell
gh auth login --hostname github.com --git-protocol https --web
gh auth setup-git
gh auth status
```

Ikuti URL dan kode satu kali yang ditampilkan, login ke GitHub dengan email, lalu setujui otorisasi. `gh auth setup-git` menghubungkan Git dengan kredensial aman GitHub CLI. Jika `gh` belum dikenali, pasang GitHub CLI dari `https://cli.github.com/`, buka ulang PowerShell, lalu jalankan setup di atas. Jangan menaruh token GitHub di file project atau perintah terminal.

### Setiap kali mengirim perubahan

Buka PowerShell di folder project:

```powershell
Set-Location "C:\Users\dosman\Projects\WEB DOSMAN"
git pull --rebase --autostash
git status
npm.cmd run build
git add <file-yang-diubah>
git diff --cached --check
git diff --cached
git commit -m "jenis: ringkasan perubahan"
git push origin main
```

Periksa `git diff --cached` sebelum commit. Gunakan `git add -A` hanya jika memang ingin memasukkan semua perubahan yang terlihat di `git status`. Jangan commit file `.env`, password, API key, database lokal, atau kredensial lainnya. Jika `git push` menolak autentikasi, cek `gh auth status`, lalu jalankan kembali `gh auth setup-git`.

### Deploy commit yang sudah di-push

Pastikan sedang berada di jaringan LAN yang dapat mencapai `192.168.50.249`, kemudian dari PowerShell jalankan:

```powershell
ssh dosman@192.168.50.249 "/home/dosman/deploy.sh"
```

Masukkan password SSH secara interaktif bila diminta; jangan menaruh password pada command atau file. Pada koneksi pertama, cocokkan fingerprint host CT 115 dengan nilai pada tabel di atas sebelum menerima host key. Skrip deploy akan pull branch `main`, memasang dependency, menjalankan `prisma generate` dan `prisma db push`, build Next.js, lalu reload PM2. Tunggu sampai skrip selesai dan pastikan tidak ada error.

Jika lebih nyaman menjalankan langkah secara terpisah:

```powershell
ssh dosman@192.168.50.249
```

Setelah login SSH berhasil, jalankan di shell server:

```bash
/home/dosman/deploy.sh
```

Verifikasi website dan halaman admin setelah deploy:

```powershell
Invoke-WebRequest -Uri "https://sman1-gianyar.sch.id" -UseBasicParsing
Invoke-WebRequest -Uri "https://sman1-gianyar.sch.id/admin/login" -UseBasicParsing
```

Kedua alamat diharapkan memberi HTTP `200`. Jangan menjalankan deploy saat perubahan belum di-push ke `main`; server hanya mengambil commit yang tersedia di GitHub.

### Perintah Cepat Deploy (Pull dari GitHub) & Akses CT 115:
```powershell
# Update server CT 115 dari GitHub via Proxmox (atau langsung via Tailscale setelah aktif):
.\plink.exe -batch -hostkey "SHA256:kPS2jMSf03prCr465f77J2cRjNq/1Fbyaz24ULf+vN4" root@100.102.109.39 "pct exec 115 -- su - dosman -c '/home/dosman/deploy.sh'"

# Masuk via LAN / Tailscale (setelah Tailscale diaktifkan):
.\plink.exe -batch -hostkey "SHA256:HzYXmk4tiNIlXomfkbKvN117woxNx7bmRUnqTV1rENY" dosman@192.168.50.249 "/home/dosman/deploy.sh"

# Aktivasi Tailscale dari host Proxmox (akan memunculkan tautan login Tailscale):
.\plink.exe -batch -hostkey "SHA256:kPS2jMSf03prCr465f77J2cRjNq/1Fbyaz24ULf+vN4" root@100.102.109.39 "pct exec 115 -- tailscale up"
```

---

## 📦 Referensi Legacy: Server Lama VM `webdosman` (SIMAK / Server Bersama)

> VM lama `webdosman` tetap melayani aplikasi lain (seperti SIMAK di `/www/wwwroot/36.93.15.146`). Informasi di bawah dipertahankan sebagai referensi.

| Parameter | Nilai Konfigurasi | Keterangan |
| :--- | :--- | :--- |
| **Hostname** | `webdosman` | VM Ubuntu 24.04.3 LTS (Noble) di Proxmox |
| **Host / IP Tailscale** | `100.73.61.126` | Akses privat via Tailscale VPN |
| **IP Publik** | `36.93.15.146` | Akses jaringan luar / DNS |
| **SSH Username** | `dosman` | User SSH dengan hak sudo |
| **SSH & Sudo Password** | `$env:DOSMAN_SSH_PW` | Simpan di environment variable lokal, jangan commit ke Git |
| **Host Key Fingerprint (`plink`)** | `SHA256:D9SSqp9hA50fNvSPW5yZZJQ6oGEjF3OEC/ScLc5HSlU` | Host key fingerprint untuk batch script |
| **Web Panel** | aaPanel (`/www/server/`) | Manajemen Nginx, Database, Cron & SSL |
| **Path Webroot Proyek** | `/www/wwwroot/website-dosman` | Direktori aplikasi Next.js di server |
| **Local Tool** | `./plink.exe` | Binary PuTTY Plink di root repositori lokal |

---

## ⚡ Perintah Eksekusi Cepat via PowerShell (Local to Server)

Untuk mengeksekusi perintah di server dari terminal PowerShell lokal:

```powershell
.\plink.exe -batch -hostkey "SHA256:D9SSqp9hA50fNvSPW5yZZJQ6oGEjF3OEC/ScLc5HSlU" -pw $env:DOSMAN_SSH_PW dosman@100.73.61.126 "<perintah_linux_di_sini>"
```

### Contoh Pengecekan Status Sistem:
```powershell
# Cek beban CPU & RAM server:
.\plink.exe -batch -hostkey "SHA256:D9SSqp9hA50fNvSPW5yZZJQ6oGEjF3OEC/ScLc5HSlU" -pw $env:DOSMAN_SSH_PW dosman@100.73.61.126 "free -h; uptime"

# Cek daftar proses PM2 yang berjalan:
.\plink.exe -batch -hostkey "SHA256:D9SSqp9hA50fNvSPW5yZZJQ6oGEjF3OEC/ScLc5HSlU" -pw $env:DOSMAN_SSH_PW dosman@100.73.61.126 "pm2 list"

# Cek status Nginx:
.\plink.exe -batch -hostkey "SHA256:D9SSqp9hA50fNvSPW5yZZJQ6oGEjF3OEC/ScLc5HSlU" -pw $env:DOSMAN_SSH_PW dosman@100.73.61.126 "systemctl status nginx"
```

---

## 🛠️ Stack & Lingkungan Runtime di Server

- **Sistem Operasi:** Ubuntu 24.04.3 LTS (Kernel 6.8, 4 vCPU Intel Xeon, RAM 8GB)
- **Node.js Runtime:** Node.js v18.19.1 & npm 9.2.0
- **Process Manager:** PM2 (`/usr/local/bin/pm2`)
- **Web Server:** Nginx (HTTP/2 & HTTP/3 QUIC enabled, Let's Encrypt SSL)
- **Database:** MariaDB / MySQL (Active di localhost port 3306)
- **PHP Runtime (Sistem Lain):** PHP 8.4 (`php-fpm-84` melayani SIMS DOSMAN di `/www/wwwroot/36.93.15.146`)

---

## 🚀 Alur Deployment Aplikasi Next.js (Website DOSMAN)

### 1. Build Lokal / Git Push
```powershell
# Build dan verifikasi di lokal:
npm run build

# Push ke repositori GitHub:
git add .
git commit -m "feat: pembaruan website dosman"
git push origin main
```

### 2. Pull & Reload di Server Production (via PM2)
```powershell
.\plink.exe -batch -hostkey "SHA256:D9SSqp9hA50fNvSPW5yZZJQ6oGEjF3OEC/ScLc5HSlU" -pw $env:DOSMAN_SSH_PW dosman@100.73.61.126 "cd /www/wwwroot/website-dosman && git pull origin main && npm install --production && npm run build && pm2 reload website-dosman || pm2 start npm --name 'website-dosman' -- start -- -p 3000"
```

---

## 🌐 Konfigurasi Reverse Proxy Nginx (aaPanel)

Lokasi vhost Nginx di server: `/www/server/panel/vhost/nginx/`

Template konfigurasi blok Nginx untuk meneruskan traffic domain ke Next.js (Port 3000):

```nginx
server {
    listen 80;
    listen 443 ssl http2;
    server_name sman1-gianyar.sch.id www.sman1-gianyar.sch.id;

    # SSL Certificate Let's Encrypt
    ssl_certificate /www/server/panel/vhost/cert/sman1-gianyar.sch.id/fullchain.pem;
    ssl_certificate_key /www/server/panel/vhost/cert/sman1-gianyar.sch.id/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Blokir akses berkas rahasia
    location ~ /\. {
        deny all;
    }

    access_log /www/wwwlogs/website-dosman.log;
    error_log /www/wwwlogs/website-dosman.error.log;
}
```

---

## 🛡️ Kebijakan Keamanan Kritis
1. Port Node.js (misal port 3000) **wajib bind di `127.0.0.1`**, jangan pernah expose ke IP publik `36.93.15.146` tanpa melalui Nginx.
2. Selalu gunakan jaringan privat **Tailscale (`100.73.61.126`)** untuk SSH, pengelolaan server, dan rilis aplikasi.
3. Database MariaDB diakses menggunakan user lokal terbatas, bukan user `root`.
