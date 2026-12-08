"""Blocco della rete: lo strumento non parla con nessun server.

Si chiama `lock()` prima di qualsiasi altra cosa. Da quel momento ogni connessione
verso un indirizzo che non sia questo PC (127.0.0.1 / ::1 / localhost) alza OfflineError,
anche quelle che una libreria esterna (per esempio il modello di scrittura a mano)
provasse a fare da sola. Le variabili HF_HUB_OFFLINE e TRANSFORMERS_OFFLINE dicono
inoltre alle librerie di Hugging Face di usare solo i file già scaricati.
"""
import os
import socket

LOCAL_HOSTS = {"127.0.0.1", "::1", "localhost", "0:0:0:0:0:0:0:1"}


class OfflineError(ConnectionError):
    pass


_locked = False


def _host_of(address):
    if isinstance(address, tuple) and address:
        return str(address[0])
    return str(address)  # socket Unix: è locale


def _check(address):
    if isinstance(address, (str, bytes)) and not isinstance(address, tuple):
        return  # socket Unix (percorso di file): locale
    host = _host_of(address)
    if host not in LOCAL_HOSTS:
        raise OfflineError("Rete bloccata: lo strumento lavora solo su questo PC (tentativo verso %s)." % host)


def lock():
    """Blocca ogni connessione di rete verso l'esterno, per tutto il processo."""
    global _locked
    if _locked:
        return
    for k in ("HF_HUB_OFFLINE", "TRANSFORMERS_OFFLINE", "HF_DATASETS_OFFLINE"):
        os.environ[k] = "1"
    os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
    # niente proxy: nessuna libreria può uscire passando da un proxy locale
    for k in ("HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "http_proxy", "https_proxy", "all_proxy"):
        os.environ.pop(k, None)
    os.environ["NO_PROXY"] = os.environ["no_proxy"] = "*"

    orig_connect = socket.socket.connect
    orig_connect_ex = socket.socket.connect_ex
    orig_create = socket.create_connection
    orig_getaddrinfo = socket.getaddrinfo

    def connect(self, address):
        if self.family in (socket.AF_INET, socket.AF_INET6):
            _check(address)
        return orig_connect(self, address)

    def connect_ex(self, address):
        if self.family in (socket.AF_INET, socket.AF_INET6):
            _check(address)
        return orig_connect_ex(self, address)

    def create_connection(address, *a, **kw):
        _check(address)
        return orig_create(address, *a, **kw)

    def getaddrinfo(host, *a, **kw):
        if host is not None and str(host) not in LOCAL_HOSTS:
            raise OfflineError("Rete bloccata: nessuna risoluzione di nomi (%s)." % host)
        return orig_getaddrinfo(host, *a, **kw)

    socket.socket.connect = connect
    socket.socket.connect_ex = connect_ex
    socket.create_connection = create_connection
    socket.getaddrinfo = getaddrinfo
    _locked = True


def is_locked():
    return _locked
