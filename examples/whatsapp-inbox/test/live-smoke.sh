#!/bin/sh
# Starts the built image in live mode with made-up keys. Meta is out of reach, so nothing is sent.
set -eu
image=${1:-whatsapp-inbox-app}
url=http://127.0.0.1:3059

docker run --detach --rm --name inbox-live-smoke --publish 127.0.0.1:3059:3000 --add-host graph.facebook.com:127.0.0.1 \
    --env CLOUD_API_ACCESS_TOKEN=made-up --env WA_PHONE_NUMBER_ID=1 --env APP_SECRET=app-secret \
    --env WEBHOOK_VERIFICATION_TOKEN=verify --env DASHBOARD_PASSWORD=password "$image" >/dev/null
trap 'docker stop inbox-live-smoke >/dev/null' EXIT
curl --silent --fail --retry 20 --retry-delay 1 --retry-all-errors $url/api/health >/dev/null

expect() { # status, then arguments of curl
    wanted=$1; shift
    got=$(curl --silent --output /dev/null --write-out '%{http_code}' "$@")
    [ "$got" = "$wanted" ] || { echo "Expected $wanted, got $got: $*"; exit 1; }
}
for path in / /api/chats /api/setup /api/media/1; do expect 401 "$url$path"; done
expect 401 --request POST --data '{}' $url/api/send
expect 401 --request POST --data '{}' $url/api/simulate
expect 404 --user admin:password --request POST --data '{}' $url/api/simulate

body='{"object":"whatsapp_business_account","entry":[{"id":"1","changes":[{"field":"messages","value":{"messaging_product":"whatsapp","metadata":{"display_phone_number":"15550100000","phone_number_id":"1"},"contacts":[{"wa_id":"15550100001","profile":{"name":"Ana"}}],"messages":[{"from":"15550100001","id":"wamid.1","timestamp":"1798000000","type":"text","text":{"body":"Hello"}}]}}]}]}'
signature=$(printf %s "$body" | openssl dgst -sha256 -hmac app-secret | sed 's/.* //')
expect 401 --data "$body" $url/api/webhook
expect 200 --data "$body" --header "x-hub-signature-256: sha256=$signature" $url/api/webhook
curl --silent --user admin:password "$url/api/chats?contact=15550100001" | grep -q '"body":"Hello"'
echo 'Live mode works.'
