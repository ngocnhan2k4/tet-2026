#!/bin/bash
# Đặt nginx trước game và bật HTTPS. Chạy trên máy chủ: sudo bash tools/https.sh chotet.site
# Chạy lại nhiều lần cũng được. Cổng 443 phải mở sẵn ở mục Networking của Lightsail.
set -euo pipefail
D="${1:?thiếu tên miền}"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq nginx certbot python3-certbot-nginx >/tmp/https-cai.log 2>&1 || { tail -20 /tmp/https-cai.log; exit 1; }

cat > /etc/nginx/snippets/chotet.conf <<'N'
location / {
    proxy_pass http://127.0.0.1:3979;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $connection_upgrade;
    proxy_read_timeout 1h;
    proxy_send_timeout 1h;
}
N
# đã có chứng chỉ thì giữ nguyên file (certbot đã thêm phần 443 vào đó)
if ! grep -qs managed /etc/nginx/sites-available/chotet; then
cat > /etc/nginx/sites-available/chotet <<N
map \$http_upgrade \$connection_upgrade { default upgrade; '' close; }
# vào bằng IP thì vẫn chơi được như trước
server { listen 80 default_server; listen [::]:80 default_server; server_name _; include snippets/chotet.conf; }
server { listen 80; listen [::]:80; server_name $D; include snippets/chotet.conf; }
N
fi
ln -sf /etc/nginx/sites-available/chotet /etc/nginx/sites-enabled/chotet
rm -f /etc/nginx/sites-enabled/default
nginx -t

# game lui về cổng trong, nhường cổng 80 cho nginx
mkdir -p /etc/systemd/system/chotet.service.d
printf '[Service]\nEnvironment=PORT=3979\nEnvironment=HOST=127.0.0.1\n' > /etc/systemd/system/chotet.service.d/cong.conf
systemctl daemon-reload
systemctl restart chotet
systemctl enable -q nginx
systemctl restart nginx
for _ in 1 2 3 4 5 6 7 8 9 10; do curl -fs -m 2 http://127.0.0.1/healthz >/dev/null && break; sleep 1; done
curl -fs -m 3 http://127.0.0.1/healthz >/dev/null || { echo "LOI: game khong tra loi qua nginx"; exit 1; }
echo "HTTP qua nginx: OK"

certbot --nginx -d "$D" --non-interactive --agree-tos --register-unsafely-without-email --redirect
certbot renew --dry-run 2>&1 | tail -3
echo "XONG https://$D"
