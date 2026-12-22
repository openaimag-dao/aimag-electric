"""Tell Bing, Yandex and other IndexNow engines which public pages changed.

Reads the live sitemap and submits URLs whose <lastmod> is recent. Pages
without <lastmod> (landing and static pages) go out only with --all.
The key is public by design: engines check it at https://www.aimag.kz/<key>.txt

  python3 scripts/indexnow.py --days 2      # what the daily workflow runs
  python3 scripts/indexnow.py --all         # everything, after a big release
  python3 scripts/indexnow.py --all --dry-run
"""

import argparse
import datetime
import json
import urllib.request
import xml.etree.ElementTree as ET

HOST = "www.aimag.kz"
KEY = "da879dedbe35fe2540e1f3f384b394de"
ENDPOINT = "https://api.indexnow.org/indexnow"
BATCH = 10_000
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}


def recent(lastmod, since):
    if not lastmod:
        return False
    moment = datetime.datetime.fromisoformat(lastmod.replace("Z", "+00:00"))
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=datetime.timezone.utc)
    return moment >= since


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--days", type=float, default=2)
    parser.add_argument("--all", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    headers = {"User-Agent": "AIMAG-IndexNow/1.0"}
    request = urllib.request.Request(f"https://{HOST}/sitemap.xml", headers=headers)
    with urllib.request.urlopen(request, timeout=60) as response:
        root = ET.fromstring(response.read())
    since = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=args.days)
    urls = [
        node.findtext("s:loc", namespaces=NS)
        for node in root.findall("s:url", NS)
        if args.all or recent(node.findtext("s:lastmod", namespaces=NS), since)
    ]
    print(f"{len(urls)} URLs to submit")
    if args.dry_run:
        print("\n".join(urls[:10]))
        return
    for start in range(0, len(urls), BATCH):
        body = json.dumps({"host": HOST, "key": KEY, "urlList": urls[start : start + BATCH]})
        post = urllib.request.Request(
            ENDPOINT,
            data=body.encode(),
            headers={**headers, "Content-Type": "application/json; charset=utf-8"},
        )
        with urllib.request.urlopen(post, timeout=60) as response:
            print("IndexNow:", response.status)


if __name__ == "__main__":
    main()
