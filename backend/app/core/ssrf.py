import asyncio
import ipaddress
import socket
from dataclasses import dataclass
from urllib.parse import urlsplit

PORTS = {"http": 80, "https": 443}
# Plages IPv6 capables d'encapsuler une adresse IPv4 interne.
BLOCKED = [ipaddress.ip_network(n) for n in ("64:ff9b::/96", "64:ff9b:1::/48", "2002::/16")]


class UnsafeURL(ValueError):
    pass


@dataclass(frozen=True)
class Target:
    scheme: str
    host: str
    port: int
    ip: str


def is_public(value: str) -> bool:
    ip = ipaddress.ip_address(value)
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped:
        ip = ip.ipv4_mapped
    return ip.is_global and not ip.is_multicast and not any(ip in net for net in BLOCKED)


async def resolve_public(url: str) -> Target:
    try:
        parts = urlsplit(url)
        port = parts.port
        host = (parts.hostname or "").encode("idna").decode()
    except ValueError as exc:
        raise UnsafeURL("URL invalide") from exc
    if parts.scheme not in PORTS or not host:
        raise UnsafeURL("Seules les URL http et https sont acceptées")
    if parts.username or parts.password:
        raise UnsafeURL("Identifiants interdits dans l'URL")
    if port not in (None, PORTS[parts.scheme]):
        raise UnsafeURL("Port non autorisé")
    port = PORTS[parts.scheme]
    try:
        infos = await asyncio.wait_for(
            asyncio.get_running_loop().getaddrinfo(host, port, type=socket.SOCK_STREAM), 5
        )
    except (OSError, TimeoutError) as exc:
        raise UnsafeURL("Domaine introuvable") from exc
    addresses = [info[4][0] for info in infos]
    if not addresses or not all(is_public(a) for a in addresses):
        raise UnsafeURL("Adresse non publique")
    return Target(parts.scheme, host, port, addresses[0])
