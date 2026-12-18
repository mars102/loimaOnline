#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
conf=/root/investhold-prod/nginx/conf.d/zz-loimaonline.conf
proxy=investhold-nginx
domain=loimaonline.ru
nginx_cmd(){ docker exec "$proxy" nginx "$@"; }
install_site(){
  local previous
  previous=$(mktemp)
  if [[ -e "$conf" ]]; then
    grep -qx '# Managed by loima-online' "$conf" || { echo "Unknown configuration at $conf"; return 1; }
    cp "$conf" "$previous"
  fi
  install -m 644 "loima.$1" "$conf.new"
  mv "$conf.new" "$conf"
  if ! nginx_cmd -t || ! nginx_cmd -s reload || ! check_site "$1"; then
    if [[ -s "$previous" ]]; then install -m 644 "$previous" "$conf"; else mv "$conf" "$conf.failed"; fi
    nginx_cmd -t && nginx_cmd -s reload
    echo 'Loima check failed, restored previous proxy configuration' >&2
    return 1
  fi
  unlink "$previous"
}
check_site(){
  local port=80
  if [[ $1 == https ]]; then port=443; fi
  for i in {1..12}; do
    if curl --max-time 4 -fsS --resolve "$domain:$port:127.0.0.1" "$1://$domain/" | cmp -s dist/index.html -; then return 0; fi
    sleep 1
  done
  return 1
}
nginx_cmd -t
case "${1:-}" in
  http)
    test -s dist/index.html
    docker compose up -d
    docker compose exec -T game nginx -t
    if [[ -e "$conf" ]] && grep -q ssl_certificate "$conf"; then check_site https; else install_site http; fi
    echo 'Loima OK'
    ;;
  https)
    check_site http
    docker volume inspect investhold-prod_letsencrypt investhold-prod_certbot_www >/dev/null
    read -rp 'Email for Let’s Encrypt: ' email
    test -n "$email"
    docker run --rm -v investhold-prod_letsencrypt:/etc/letsencrypt -v investhold-prod_certbot_www:/var/www/certbot certbot/certbot certonly --webroot -w /var/www/certbot --agree-tos --non-interactive --email "$email" --cert-name "$domain" -d "$domain"
    install_site https
    echo 'https://loimaonline.ru OK'
    ;;
  *) echo 'Usage: bash setup.sh http|https'; exit 2 ;;
esac
