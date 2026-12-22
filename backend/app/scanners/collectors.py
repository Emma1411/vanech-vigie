import asyncio
import ssl
import time
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, urlunsplit

import dns.asyncresolver
import dns.exception
import dns.resolver
import httpx2

from app.core.ssrf import UnsafeURL, resolve_public

MAX_BYTES = 1_000_000
HEADERS = (
    "strict-transport-security",
    "content-security-policy",
    "x-content-type-options",
    "x-frame-options",
    "referrer-policy",
)


class ScriptParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.sources: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        source = dict(attrs).get("src")
        if tag == "script" and source:
            self.sources.append(source)


def third_party(html: str, page_url: str) -> list[str]:
    parser = ScriptParser()
    parser.feed(html)
    own = (urlsplit(page_url).hostname or "").removeprefix("www.")
    domains = set()
    for source in parser.sources:
        try:
            host = urlsplit(urljoin(page_url, source)).hostname
        except ValueError:
            continue
        if host and host != own and not host.endswith("." + own):
            domains.add(host)
    return sorted(domains)


async def fetch_page(url: str, transport: httpx2.AsyncBaseTransport | None = None) -> dict:
    current = url
    limits = httpx2.Limits(max_keepalive_connections=0)
    async with httpx2.AsyncClient(
        timeout=8, trust_env=False, follow_redirects=False, limits=limits, transport=transport
    ) as client:
        for _ in range(4):
            target = await resolve_public(current)
            parts = urlsplit(current)
            ip = f"[{target.ip}]" if ":" in target.ip else target.ip
            pinned = urlunsplit((target.scheme, ip, parts.path or "/", parts.query, ""))
            headers = {
                "Host": target.host,
                "Accept-Encoding": "identity",
                "User-Agent": "VanechVigie/0.3",
            }
            async with client.stream(
                "GET", pinned, headers=headers, extensions={"sni_hostname": target.host}
            ) as response:
                location = response.headers.get("location")
                if response.status_code in (301, 302, 303, 307, 308) and location:
                    current = urljoin(current, location)
                    continue
                encoding = response.headers.get("content-encoding", "identity")
                scripts = None
                if response.status_code < 400 and encoding == "identity":
                    body = bytearray()
                    async for chunk in response.aiter_bytes():
                        body += chunk
                        if len(body) >= MAX_BYTES:
                            break
                    html = bytes(body[:MAX_BYTES]).decode("utf-8", "replace")
                    scripts = third_party(html, current)
                return {
                    "final_url": current.split("?")[0],
                    "status": response.status_code,
                    "headers": {name: name in response.headers for name in HEADERS},
                    "scripts": scripts,
                }
    raise UnsafeURL("Trop de redirections")


async def tls_info(host: str, ip: str) -> dict | None:
    context = ssl.create_default_context()
    context.minimum_version = ssl.TLSVersion.TLSv1_2
    try:
        _, writer = await asyncio.wait_for(
            asyncio.open_connection(ip, 443, ssl=context, server_hostname=host), 8
        )
    except ssl.SSLCertVerificationError:
        return {"valid": False, "issuer": None, "days_left": None}
    except (OSError, TimeoutError):
        return None
    cert = writer.get_extra_info("peercert")
    writer.close()
    issuer = dict(item[0] for item in cert["issuer"]).get("organizationName")
    days = int((ssl.cert_time_to_seconds(cert["notAfter"]) - time.time()) // 86400)
    return {"valid": True, "issuer": issuer, "days_left": days}


async def _records(name, rtype: str) -> list[str] | None:
    try:
        answer = await dns.asyncresolver.resolve(name, rtype, lifetime=5)
    except (dns.resolver.NoAnswer, dns.resolver.NXDOMAIN):
        return []
    except dns.exception.DNSException:
        return None
    return sorted(record.to_text().lower() for record in answer)


async def dns_info(host: str) -> dict:
    try:
        zone = await dns.asyncresolver.zone_for_name(host, lifetime=5)
        ns = await _records(zone, "NS")
    except dns.exception.DNSException:
        ns = None
    a, aaaa, mx = await asyncio.gather(
        _records(host, "A"), _records(host, "AAAA"), _records(host, "MX")
    )
    return {"NS": ns, "A": a, "AAAA": aaaa, "MX": mx}


async def collect(url: str) -> dict:
    await resolve_public(url)
    start = time.perf_counter()
    try:
        page = await asyncio.wait_for(fetch_page(url), 20)
        elapsed = round((time.perf_counter() - start) * 1000)
    except (httpx2.HTTPError, TimeoutError):
        page = {"final_url": url.split("?")[0], "status": None, "headers": None, "scripts": None}
        elapsed = None
    target = await resolve_public(page["final_url"])
    records = await dns_info(target.host)
    tls = await tls_info(target.host, target.ip) if target.scheme == "https" else None
    return {
        **page,
        "host": target.host,
        "tls": tls,
        "dns": records,
        "response_ms": elapsed,
        "scanned_at": int(time.time()),
    }
