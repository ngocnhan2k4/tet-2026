# Lên bản mới trên máy chủ: sh len.sh (có khởi động lại), sh len.sh k (chỉ kéo mã, cho bản chỉ đổi phần trình duyệt)
git pull --ff-only -q || exit 1
if [ "$1" = k ]; then echo DAPULL; else sudo systemctl restart chotet && sleep 2 && systemctl is-active chotet && echo DARESTART; fi
