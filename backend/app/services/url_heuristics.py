import ipaddress
import re
from difflib import SequenceMatcher
from urllib.parse import urlparse


SUSPICIOUS_TLDS = {
    ".zip",
    ".mov",
    ".top",
    ".click",
    ".work",
    ".gq",
    ".tk",
    ".ml",
    ".cf",
    ".ga",
}

SHORTENERS = {
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "is.gd",
    "ow.ly",
    "cutt.ly",
    "rb.gy",
    "shorturl.at",
}

STRONG_HOST_WORDS = {
    "login",
    "verify",
    "verification",
    "secure",
    "account",
    "signin",
    "password",
    "wallet",
    "payment",
    "update",
    "confirm",
    "support",
}

BRAND_DOMAINS = {
    "paypal": {
        "paypal.com",
        "paypal.me",
    },
    "apple": {
        "apple.com",
        "icloud.com",
    },
    "appleid": {
        "apple.com",
        "icloud.com",
    },
    "microsoft": {
        "microsoft.com",
        "microsoftonline.com",
        "live.com",
        "office.com",
    },
    "google": {
        "google.com",
        "gmail.com",
    },
    "amazon": {
        "amazon.com",
    },
    "facebook": {
        "facebook.com",
        "fb.com",
    },
    "instagram": {
        "instagram.com",
    },
    "netflix": {
        "netflix.com",
    },
    "linkedin": {
        "linkedin.com",
    },
}


LEET_TRANSLATION = str.maketrans(
    {
        "0": "o",
        "1": "i",
        "3": "e",
        "4": "a",
        "5": "s",
        "7": "t",
        "@": "a",
        "$": "s",
    }
)


def _base_domain(host: str) -> str:
    labels = [x for x in host.lower().split(".") if x]

    if len(labels) < 2:
        return host.lower()

    common_two_part_suffixes = {
        "co.uk",
        "org.uk",
        "ac.uk",
        "gov.uk",
        "com.au",
        "net.au",
        "co.in",
        "com.br",
    }

    suffix = ".".join(labels[-2:])

    if suffix in common_two_part_suffixes and len(labels) >= 3:
        return ".".join(labels[-3:])

    return suffix


def _normalized_token(value: str) -> str:
    value = value.lower().translate(LEET_TRANSLATION)
    return re.sub(r"[^a-z0-9]", "", value)


def _brand_impersonation(host: str):
    base = _base_domain(host)

    base_label = base.split(".")[0]
    base_norm = _normalized_token(base_label)

    host_labels = [x for x in host.lower().split(".") if x]

    hits = []
    typo_hits = []

    for brand, official_domains in BRAND_DOMAINS.items():

        token_present = any(
            _normalized_token(label) == brand
            or brand in _normalized_token(label)
            for label in host_labels
        )

        if token_present and base not in official_domains:
            hits.append(brand)
            continue

        if len(base_norm) >= 6:
            ratio = SequenceMatcher(
                None,
                base_norm,
                brand,
            ).ratio()

            if (
                ratio >= 0.88
                and base not in official_domains
                and base_norm != brand
            ):
                typo_hits.append((brand, ratio))

    return hits, typo_hits


def analyze_url_heuristics(url: str):
    p = urlparse(url)

    host = (p.hostname or "").lower().rstrip(".")

    path_query = f"{p.path}?{p.query}".lower()

    indicators = []
    reasons = []

    score = 0

    strong_phishing_signal = False

    def add(
        name,
        status,
        detail,
        weight=0,
        strong=False,
    ):
        nonlocal score
        nonlocal strong_phishing_signal

        indicators.append(
            {
                "name": name,
                "status": status,
                "detail": detail,
                "weight": weight,
            }
        )

        if weight > 0:
            score += weight
            reasons.append(detail)

        if strong:
            strong_phishing_signal = True

    # ---------------------------------------------------------
    # 1. IP ADDRESS CHECK
    # ---------------------------------------------------------

    try:
        ipaddress.ip_address(host)

        add(
            "IP address host",
            "RISK",
            "The hostname is an IP address rather than a normal domain.",
            25,
        )

    except ValueError:

        add(
            "IP address host",
            "PASS",
            "The hostname is a domain name.",
            0,
        )

    # ---------------------------------------------------------
    # 2. USER INFO / @ SYMBOL
    # ---------------------------------------------------------

    if "@" in p.netloc:

        add(
            "User-info in URL",
            "RISK",
            "The URL contains user-info before the hostname, which can hide the real destination.",
            25,
            True,
        )

    else:

        add(
            "User-info in URL",
            "PASS",
            "No user-info component was found.",
            0,
        )

    # ---------------------------------------------------------
    # 3. PUNYCODE
    # ---------------------------------------------------------

    if "xn--" in host:

        add(
            "Punycode hostname",
            "RISK",
            "The hostname contains punycode; this can be legitimate but is a useful impersonation signal.",
            20,
        )

    else:

        add(
            "Punycode hostname",
            "PASS",
            "No punycode hostname was found.",
            0,
        )

    # ---------------------------------------------------------
    # 4. SUSPICIOUS TLD
    # ---------------------------------------------------------

    if any(host.endswith(tld) for tld in SUSPICIOUS_TLDS):

        add(
            "High-risk TLD signal",
            "RISK",
            "The domain uses a TLD frequently seen in abuse reports; this is not conclusive by itself.",
            15,
        )

    else:

        add(
            "TLD signal",
            "PASS",
            "No configured high-risk TLD signal was found.",
            0,
        )

    # ---------------------------------------------------------
    # 5. SUBDOMAIN DEPTH
    # ---------------------------------------------------------

    subdomains = host.split(".") if host else []

    if len(subdomains) >= 5:

        add(
            "Excessive subdomains",
            "RISK",
            "The hostname contains an unusually large number of subdomain levels.",
            12,
        )

    else:

        add(
            "Subdomain depth",
            "PASS",
            "Subdomain depth is within the normal heuristic range.",
            0,
        )

    # ---------------------------------------------------------
    # 6. URL LENGTH
    # ---------------------------------------------------------

    if len(url) > 220:

        add(
            "Long URL",
            "RISK",
            "The URL is unusually long and may contain obfuscation or tracking parameters.",
            8,
        )

    else:

        add(
            "URL length",
            "PASS",
            "URL length is within the normal heuristic range.",
            0,
        )

    # ---------------------------------------------------------
    # 7. SENSITIVE KEYWORDS
    # ---------------------------------------------------------

    keyword_hits = [
        word
        for word in STRONG_HOST_WORDS
        if word in host
    ]

    if len(keyword_hits) >= 2:

        add(
            "Credential/payment keywords",
            "RISK",
            (
                "The hostname contains multiple sensitive keywords: "
                + ", ".join(sorted(keyword_hits))
                + "."
            ),
            22,
        )

    elif len(keyword_hits) == 1:

        add(
            "Credential/payment keyword",
            "RISK",
            (
                "The hostname contains a sensitive keyword: "
                + keyword_hits[0]
                + "."
            ),
            8,
        )

    else:

        add(
            "Sensitive hostname words",
            "PASS",
            "No configured sensitive keyword was found in the hostname.",
            0,
        )

    # ---------------------------------------------------------
    # 8. BRAND IMPERSONATION
    # ---------------------------------------------------------

    brand_hits, typo_hits = _brand_impersonation(host)

    if brand_hits:

        add(
            "Brand impersonation",
            "RISK",
            (
                "The hostname appears to use a protected brand name "
                "while the registrable domain is not an official domain "
                "for that brand: "
                + ", ".join(sorted(set(brand_hits)))
                + "."
            ),
            55,
            True,
        )

    elif typo_hits:

        brands = ", ".join(
            sorted({brand for brand, _ in typo_hits})
        )

        add(
            "Look-alike brand domain",
            "RISK",
            (
                "The registrable domain closely resembles a known "
                "brand name but is not its official domain: "
                + brands
                + "."
            ),
            55,
            True,
        )

    else:

        add(
            "Brand/domain relationship",
            "PASS",
            "No configured brand-impersonation pattern was detected.",
            0,
        )

    # ---------------------------------------------------------
    # 9. URL SHORTENER
    # ---------------------------------------------------------

    if host in SHORTENERS:

        add(
            "URL shortener",
            "RISK",
            "The URL uses a shortening service, so the final destination is hidden until resolved.",
            12,
        )

    else:

        add(
            "URL shortener",
            "PASS",
            "The hostname is not a configured URL shortener.",
            0,
        )

    # ---------------------------------------------------------
    # 10. NON-STANDARD PORT
    # ---------------------------------------------------------

    if p.port and p.port not in (80, 443):

        add(
            "Non-standard port",
            "RISK",
            f"The URL uses non-standard port {p.port}.",
            8,
        )

    else:

        add(
            "Port",
            "PASS",
            "No unusual port was detected.",
            0,
        )

    # ---------------------------------------------------------
    # 11. URL ENCODING
    # ---------------------------------------------------------

    encoded_count = len(
        re.findall(
            r"%[0-9a-fA-F]{2}",
            path_query,
        )
    )

    if encoded_count >= 8:

        add(
            "Heavy URL encoding",
            "RISK",
            "The path/query contains unusually many percent-encoded bytes.",
            10,
        )

    else:

        add(
            "URL encoding",
            "PASS",
            "No unusually heavy URL encoding was detected.",
            0,
        )

    # ---------------------------------------------------------
    # FINAL SCORE
    # ---------------------------------------------------------

    score = min(score, 100)

    return (
        score,
        indicators,
        reasons,
        strong_phishing_signal,
    )


def classify_heuristic(
    score: int,
    strong_signal_count: int,
    strong_phishing_signal: bool = False,
) -> str:

    # Strong phishing/brand impersonation
    if strong_phishing_signal:

        return "PHISHING / MALICIOUS"

    # Multiple strong risk indicators
    if score >= 55 and strong_signal_count >= 1:

        return "PHISHING / MALICIOUS"

    # Medium-risk URL
    if score >= 25:

        return "SUSPICIOUS"

    # Very low-risk URL
    return "SAFE"