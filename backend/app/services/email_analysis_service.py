"""
Reality Check - Email analysis module (v2, drop-in replacement)

HOW IT WORKS (viva-friendly summary)
------------------------------------
Old logic : start from SAFE, add risk points, "if risk is small -> SAFE".
            Problem: "no evidence of attack" was treated as "evidence of safety".
New logic : TWO separate questions are answered.

  1) RISK  = how much evidence of an attack do we see?   (points, 0-100)
  2) TRUST = do we have positive evidence the email is genuine?
             (sender verified by SPF/DKIM/DMARC, links stay on the sender's
              own domain, enough readable content to judge)

  Final verdict
     risk >= 30                      -> PHISHING / MALICIOUS
     risk 10..29                     -> SUSPICIOUS
     risk < 10  AND enough trust     -> SAFE
     risk < 10  AND not enough trust -> UNKNOWN / INCONCLUSIVE

So an email is SAFE only when we can positively explain why; otherwise the
honest answer is UNKNOWN.

Risk evidence comes from five independent places:
  A. Sender identity   (look-alike domain, brand in display name, Reply-To)
  B. Authentication    (SPF / DKIM / DMARC results)
  C. Links             (IP links, shorteners, anchor-text mismatch, punycode,
                        brand in sub-domain) + your URL module's verdict
  D. Attachments       (.html, macros, executables, double extensions)
  E. Language          (credential / fee / gift-card / threat / urgency /
                        BEC patterns, English + Hinglish)

NOTE: the Authentication-Results header is only trustworthy when it was added
by YOUR receiving mail server (Gmail/Outlook add it). In production, strip any
such header that arrives from outside before parsing.
"""

import re
from email import policy
from email.parser import BytesParser
from urllib.parse import urlparse

from bs4 import BeautifulSoup

from app.services.url_scan_service import analyze_url_input


# =========================================================
# TUNABLE SETTINGS
# =========================================================

PHISHING_MIN = 30          # risk >= this  -> PHISHING / MALICIOUS
SUSPICIOUS_MIN = 10        # risk >= this  -> SUSPICIOUS
MIN_WORDS_FOR_SAFE = 4     # need at least this much readable text to call SAFE
REQUIRE_AUTH_FOR_SAFE = True   # SAFE needs verified sender (SPF/DKIM/DMARC)
ALLOW_CONTENT_ONLY_SAFE = False  # True: emails WITHOUT any auth header can still be SAFE when they are
                                 # long, clean and have no links/attachments (weaker evidence)
CONTENT_ONLY_MIN_WORDS = 12

V_PHISH = "PHISHING / MALICIOUS"
V_SUSP = "SUSPICIOUS"
V_SAFE = "SAFE"
V_UNKNOWN = "UNKNOWN / INCONCLUSIVE"

SOURCE = "Email parsing + content analysis + URL intelligence + authentication evidence"


# =========================================================
# REFERENCE DATA
# =========================================================

FREEMAIL = {
    "gmail.com", "googlemail.com", "yahoo.com", "yahoo.in", "yahoo.co.in",
    "outlook.com", "hotmail.com", "live.com", "msn.com", "aol.com",
    "proton.me", "protonmail.com", "icloud.com", "rediffmail.com", "zoho.com",
    "mail.com", "gmx.com", "yandex.com",
}

MULTI_SUFFIX = {
    "co.in", "org.in", "net.in", "gov.in", "nic.in", "ac.in", "edu.in", "res.in",
    "firm.in", "gen.in", "ind.in", "co.uk", "org.uk", "ac.uk", "gov.uk",
    "com.au", "net.au", "co.nz", "co.za", "com.br", "co.jp", "com.sg", "com.pk",
    "com.bd", "com.np", "co.id", "com.my", "bank.in",
}

RISKY_TLDS = {
    "xyz", "top", "biz", "info", "click", "icu", "tk", "ml", "ga", "cf", "gq",
    "work", "loan", "win", "rest", "buzz", "cyou", "monster", "zip", "mov",
    "country", "stream", "download", "men", "party", "link", "live",
}

SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "cutt.ly", "rb.gy",
    "ow.ly", "shorturl.at", "tiny.cc", "buff.ly", "lnkd.in", "s.id", "t.ly",
    "v.gd", "bl.ink", "rebrand.ly", "tr.im",
}

# brand -> (aliases that appear in names/domains, legitimate registrable domains)
BRANDS = {
    "PayPal": (["paypal"], {"paypal.com", "paypal.in", "paypalobjects.com"}),
    "Amazon": (["amazon", "amazonpay"], {"amazon.com", "amazon.in", "amazon.co.uk",
                                          "amazonaws.com", "amazonses.com", "amazon.jobs"}),
    "Microsoft": (["microsoft", "office365", "m365"],
                  {"microsoft.com", "office.com", "office365.com", "microsoftonline.com",
                   "microsoft365.com", "sharepoint.com"}),
    "Apple": (["apple", "icloud", "appleid"], {"apple.com", "icloud.com"}),
    "Google": (["google"], {"google.com", "google.co.in", "google.co.uk", "youtube.com",
                            "googleusercontent.com", "gstatic.com", "googleapis.com"}),
    "Netflix": (["netflix"], {"netflix.com"}),
    "Facebook": (["facebook", "fb"], {"facebook.com", "facebookmail.com", "fb.com", "fbcdn.net"}),
    "Instagram": (["instagram", "insta"], {"instagram.com", "cdninstagram.com"}),
    "LinkedIn": (["linkedin"], {"linkedin.com", "licdn.com"}),
    "Zoom": (["zoom"], {"zoom.us", "zoom.com"}),
    "DHL": (["dhl"], {"dhl.com", "dhl.de"}),
    "FedEx": (["fedex"], {"fedex.com"}),
    "MetaMask": (["metamask"], {"metamask.io"}),
    "GitHub": (["github"], {"github.com", "githubusercontent.com", "githubassets.com"}),
    "Spotify": (["spotify"], {"spotify.com", "scdn.co"}),
    "Flipkart": (["flipkart"], {"flipkart.com"}),
    "Swiggy": (["swiggy"], {"swiggy.in", "swiggy.com"}),
    "Zomato": (["zomato"], {"zomato.com"}),
    "Slack": (["slack"], {"slack.com"}),
    "WhatsApp": (["whatsapp"], {"whatsapp.com", "whatsapp.net"}),
    "Telegram": (["telegram"], {"telegram.org", "t.me"}),
    "HDFC Bank": (["hdfc", "hdfcbank"], {"hdfcbank.com", "hdfcbank.net", "hdfc.com", "hdfcbank.in"}),
    "SBI": (["sbi", "onlinesbi", "sbicard"], {"sbi.co.in", "onlinesbi.sbi", "onlinesbi.com",
                                               "sbicard.com", "sbi.bank.in"}),
    "ICICI Bank": (["icici", "icicibank"], {"icicibank.com", "icici.com", "iciciprulife.com"}),
    "Axis Bank": (["axisbank"], {"axisbank.com"}),
    "Paytm": (["paytm"], {"paytm.com", "paytmbank.com"}),
    "PhonePe": (["phonepe"], {"phonepe.com"}),
    "IRCTC": (["irctc"], {"irctc.co.in"}),
    "UIDAI": (["uidai"], {"uidai.gov.in"}),
    "India Post": (["indiapost"], {"indiapost.gov.in"}),
    "Income Tax Dept": (["incometax", "incometaxindia"],
                        {"incometax.gov.in", "incometaxindia.gov.in"}),
    "PM Kisan": (["pmkisan"], {"pmkisan.gov.in"}),
    "TCS": (["tcs"], {"tcs.com"}),
    "MSEDCL": (["msedcl", "mahadiscom", "mseb"], {"mahadiscom.in", "msedcl.in"}),
}

CONFUSABLES = {
    "\u0430": "a", "\u0435": "e", "\u043e": "o", "\u0440": "p", "\u0441": "c",
    "\u0443": "y", "\u0445": "x", "\u0456": "i", "\u0455": "s", "\u0501": "d",
    "\u04cf": "l", "\u0391": "a", "\u0392": "b", "\u0395": "e", "\u039f": "o",
    "\u03bf": "o", "\u03b1": "a",
}

# only real banks / government / institutions can register these, so look-alike checks do not apply
RESTRICTED_SUFFIXES = (".bank.in", ".gov.in", ".nic.in", ".ac.in", ".edu.in")

SUS_DOMAIN_WORDS = {
    "verify", "verification", "validate", "secure", "security", "login", "signin",
    "update", "kyc", "refund", "claim", "rewards", "reward", "billing", "bill", "pay",
    "payment", "support", "help", "alert", "alerts", "account", "confirm", "unlock",
    "customs", "delivery", "track", "tracking", "redeem", "wallet", "portal", "apply",
    "upgrade", "admin", "webadmin", "care", "official", "recovery", "appeal", "locked",
}

EXEC_WORDS = {
    "ceo", "cfo", "cto", "md", "director", "chairman", "president", "principal", "dean",
    "hr", "payroll", "finance", "accounts", "helpdesk", "recruiter", "careers", "hiring",
    "talent", "itdesk", "admin",
}

HIGH_RISK_EXT = {
    ".exe", ".scr", ".js", ".jse", ".vbs", ".vbe", ".bat", ".cmd", ".jar", ".msi",
    ".lnk", ".ps1", ".hta", ".com", ".pif", ".wsf", ".cpl", ".dll",
}
HTML_EXT = {".html", ".htm", ".shtml", ".xhtml", ".mht", ".mhtml"}
ARCHIVE_EXT = {".zip", ".rar", ".7z", ".iso", ".img", ".gz", ".tar", ".cab"}
MACRO_EXT = {".docm", ".xlsm", ".pptm", ".xlam", ".dotm"}
HARMLESS_EXT = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".ics", ".txt", ".bmp"}
DOUBLE_EXT_RE = re.compile(
    r"\.(?:pdf|docx?|xlsx?|pptx?|jpe?g|png|txt|rtf)\.(?:exe|scr|js|vbs|bat|cmd|jar|msi|lnk|ps1|hta|html?)$",
    re.I,
)


# =========================================================
# LANGUAGE PATTERNS (English + Hinglish)
# =========================================================

def _rx(pattern):
    return re.compile(pattern, re.I)


SECRET_OBJ = _rx(
    r"\b(?:password|passcode|credentials?|username|user id|otp|one[- ]time (?:password|code|pin)|"
    r"upi pin|atm pin|pin|cvv|cvc|card (?:number|details|pin)|recovery phrase|seed phrase|"
    r"12[- ]word|aadhaar|aadhar|pan|net ?banking|bank login|login details|2fa(?: code)?|mfa(?: code)?|"
    r"authenticator code|security code)\b"
)
ASK_VERB = _rx(
    r"\b(?:enter(?:ing)?|provid(?:e|ing)|send(?:ing)?|shar(?:e|ing)|submit(?:ting)?|confirm(?:ing)?|"
    r"verify(?:ing)?|validat(?:e|ing)|reply with|typ(?:e|ing)|giv(?:e|ing)|upload(?:ing)?|"
    r"updat(?:e|ing)|sign in with|log ?in with|login with|disclos(?:e|ing)|tell us|"
    r"daal(?:ein|e)?|dal(?:ein|e)|bhej(?:ein|o)?|batayein|bataiye|dijiye)\b"
)
# "never share your OTP" style sentences are WARNINGS, not requests
WARNING_RE = _rx(
    r"\b(?:never|do not|don't|please do not|should not|must not|will not|won't|no)\b"
    r"[^.!?\n]{0,40}\b(?:share|give|disclose|reveal|provide|send|ask|pay|charge|require\w*)\b"
)

BANK_OBJ = _rx(r"\b(?:bank account|account number|a/c|ifsc|bank details|upi id|beneficiary)\b")
PAYMENT_REDIRECT = _rx(
    r"\b(?:new|updated|changed|revised)\s+(?:bank|account|payment)\s*(?:details|account|number|information)\b"
    r"|\bupdate (?:our|the)\s+bank\b|\bpayments?\s+to\s+the\s+new\s+account\b"
    r"|\bbank details (?:have )?changed\b"
)

FEE_1 = _rx(
    r"\b(?:registration|processing|verification|training|interview|clearance|customs|delivery|"
    r"release|admission|handling|insurance|refundable|joining|document|activation)\s+"
    r"(?:fee|fees|charge|charges|duty|deposit)\b"
)
FEE_2 = _rx(r"\bpay\b[^.!?\n]{0,40}\b(?:fee|fees|charge|charges|duty)\b")
PAY_AMOUNT = _rx(r"\b(?:pay|send|transfer)\b[^.!?\n]{0,20}(?:rs\.?|\u20b9|inr)\s?[\d,]+")
DEPOSIT_RE = _rx(r"\b(?:minimum|small|initial|security|refundable|advance)\s+deposit\b")

GIFT_RE = _rx(r"\bgift\s*cards?\b|\bitunes\b|\bgoogle play (?:card|code)s?\b")
GIFT_ACTION = _rx(r"\b(?:buy|purchase|get|send|scratch|codes?|redeem|photo|picture)\b")

LOTTERY_RE = _rx(
    r"\b(?:lottery|lucky draw|lucky winner|lucky customer|jackpot|you (?:have )?won|"
    r"you(?:'re| are) (?:a )?winner|congratulations\b[^.!?\n]{0,60}\b(?:won|winner|selected|chosen)|"
    r"free gift|selected to receive|prize)\b"
)
CASHBACK_RE = _rx(
    r"\b(?:cashback|cash back|reward points?|tax refund|refund of|refund (?:pending|approved|initiated|waiting)|"
    r"points? (?:expire|expiring))\b"
)

THREAT_OBJ = _rx(
    r"\b(?:account|kyc|wallet|mailbox|mail box|password|card|connection|bijli|parcel|package|"
    r"apple id|page|profile|sim|membership|subscription|pc|computer|aadhaar|pan)\b"
)
THREAT_VERB = _rx(
    r"\b(?:suspend(?:ed)?|suspension|block(?:ed)?|clos(?:ed|e)|lock(?:ed)?|frozen|freeze|"
    r"deactivat(?:ed|e|ion)|disabled?|delet(?:ed|e)|restrict(?:ed|ion)?|terminat(?:ed|e)|"
    r"disconnect(?:ed)?|expire[sd]?|expiring|on hold|permanently)\b"
)
THREAT_HI = _rx(
    r"\b(?:band|block|lock|suspend|deactivate|expire|freeze)\s+(?:ho|hone|hoga|ho jayega|ho jayegi|kar diya)\b"
    r"|\bkat\s+(?:jayegi|jayega|jaayegi|jaayega|diya jayega)\b"
)

URGENCY_RE = _rx(
    r"\b(?:urgent(?:ly)?|immediately|asap|right away|at once|within \d+\s*(?:hours?|hrs?|minutes?|mins?)|"
    r"today only|expires? today|last (?:chance|warning|date)|final (?:notice|warning|reminder)|"
    r"act now|hurry|abhi|turant|jaldi|aaj hi|aaj raat)\b"
)

VERIFY_VERB = _rx(
    r"\b(?:verify|validate|confirm|re-?verify|update|re-?activate|unlock|restore|unblock|"
    r"authenticate|complete|upload|sign in|log ?in|login|redeem|claim)\b"
)
VERIFY_OBJ = _rx(
    r"\b(?:account|kyc|identity|details|information|password|wallet|card|profile|aadhaar|pan|"
    r"billing|payment|mailbox|ownership|email|address|id|cashback|refund)\b"
)
VERIFY_HI = _rx(
    r"\b(?:link (?:par|pe) click|click (?:karein|kare|karke)|(?:update|verify|redeem|upload|payment) karein|"
    r"abhi (?:update|verify|redeem|claim|pay))\b"
)
CLICK_RE = _rx(r"\b(?:click (?:here|below|the link|on the link|this link)|tap (?:here|the link)|follow (?:this|the) link)\b")

KYC_RE = _rx(r"\bkyc\b")
KYC_STATE = _rx(r"\b(?:pending|expired|expire|incomplete|update|verify|complete|required|nahi|karein|block)\b")

BEC_PATTERNS = [
    _rx(r"\bare you (?:at your desk|available|free)\b"),
    _rx(r"\bquick (?:favou?r|task)\b"),
    _rx(r"\bneed you to (?:buy|purchase|get|process|transfer|send|wire)\b"),
    _rx(r"\b(?:do not|don't) call\b"),
    _rx(r"\bkeep (?:this )?(?:confidential|secret|between us)\b"),
    _rx(r"\bwire (?:transfer|of|the)\b"),
    _rx(r"\burgent(?:ly)? (?:transfer|payment|wire)\b"),
    _rx(r"\bprocess (?:a|the) (?:wire|payment|transfer)\b"),
]

TECH_SUPPORT_1 = _rx(r"\byour (?:pc|computer|device|laptop|phone)\b[^.!?\n]{0,25}\b(?:virus|infected|hacked|compromised)")
TECH_SUPPORT_2 = _rx(r"\bcall\b[^.!?\n]{0,40}\d[\d -]{6,}")

TOO_GOOD = [
    _rx(r"\bguaranteed (?:returns?|income|profit|earnings?)\b"),
    _rx(r"\b\d+x returns?\b"),
    _rx(r"\brisk[- ]free\b"),
    _rx(r"\bdouble your (?:money|investment)\b"),
    _rx(r"\b(?:earn|earning|income)\b[^.!?\n]{0,30}(?:rs\.?|\u20b9|inr|\$)\s?[\d,]+[^.!?\n]{0,15}"
        r"(?:daily|per day|a day|/day|day|per month|/month|monthly|weekly|per week)"),
    _rx(r"\bwork from home\b"),
    _rx(r"\bpre-?approved loan\b"),
    _rx(r"\binstant (?:loan|cash)\b"),
    _rx(r"\bno documents? (?:needed|required)\b"),
    _rx(r"\bpart[- ]time job\b"),
    _rx(r"\bdata entry\b"),
    _rx(r"\blik(?:e|ing) (?:videos?|posts?|youtube)\b"),
    _rx(r"\btelegram (?:group|channel)\b|\bt\.me/"),
    _rx(r"\bwhatsapp (?:number|group)\b|\btalk on whatsapp\b"),
]

ROMANCE_RE = _rx(r"\b(?:saw your profile|know you better|talk on whatsapp|send my number|my (?:whatsapp )?number|hi dear)\b")
SURVEY_RE = _rx(r"\b(?:survey|voucher)\b")
SURVEY_ACTION = _rx(r"\b(?:win|get|receive|earn|enter|reward)\b")
PARCEL_RE = _rx(
    r"\b(?:parcel|package|delivery|courier|shipment|consignment)\b[^.!?\n]{0,60}"
    r"\b(?:held|hold|failed|fail|unable|reschedul\w*|undelivered|customs|unclaimed)\b"
    r"|\bdelivery attempt\b|\bconfirm (?:your )?address\b|\b(?:could not|couldn't|cannot|can't|unable to|not) be delivered\b"
    r"|\bnew delivery (?:date|slot)\b"
)
SIGNIN_ALERT = _rx(
    r"\b(?:new sign-?in|sign-?in from a new|(?:log-?in|sign-?in) from a new (?:device|location|browser)|new device|unusual (?:sign-?in|activity|login)|"
    r"suspicious (?:sign-?in|activity|login)|unauthori[sz]ed (?:transaction|activity|access|login)|"
    r"security alert|recent activity|account activity)\b"
)
PASSWORD_RESET = _rx(r"\b(?:password reset|reset your password|change your password)\b")
DOC_SHARE = _rx(r"\b(?:shared (?:a|with|the)|shared with you|view (?:the )?document|open (?:the )?document)\b")
PAYMENT_LURE = _rx(
    r"\bpayment (?:failed|declined|unsuccessful|could not|overdue|pending)\b|"
    r"\b(?:update|change) (?:your )?(?:card|payment|billing)\b|\bbilling (?:problem|issue)\b|"
    r"\b(?:invoice|bill|payment)\b[^.!?\n]{0,25}\b(?:overdue|outstanding|unpaid|past due)\b|"
    r"\b(?:overdue|outstanding|unpaid) (?:invoice|bill|payment)\b"
)
PROMO_RE = _rx(r"\b\d{2,3}% off\b|\blimited (?:time )?(?:offer|deal)|\bmega (?:deal|sale)|\bhuge sale\b|!!+|\bact now\b")
REPLY_BAIT = _rx(r"\breply (?:with|yes)\b|\breply (?:to this email )?to confirm\b")
ENABLE_CONTENT = _rx(r"\benable (?:content|macros?|editing)\b")

KNOWN_LINK_DOMAINS = {
    "google.com", "youtube.com", "facebook.com", "instagram.com", "linkedin.com", "twitter.com", "x.com",
    "github.com", "wikipedia.org", "microsoft.com", "apple.com", "amazon.com", "amazon.in", "whatsapp.com",
    "zoom.us", "medium.com", "notion.so", "slack.com", "dropbox.com", "paypal.com", "flipkart.com",
    "calendly.com", "stackoverflow.com", "mozilla.org", "python.org", "gov.in", "nic.in",
    # e-mail service providers / click-tracking hosts that real companies use
    "sendgrid.net", "list-manage.com", "mailchimp.com", "mandrillapp.com", "mailgun.org", "amazonses.com",
    "hubspotemail.net", "constantcontact.com", "campaign-archive.com", "zendesk.com", "freshdesk.com",
}
for _a, _legit in BRANDS.values():
    KNOWN_LINK_DOMAINS |= _legit

IDENTITY_PREFIXES = ("lookalike", "subdomain-brand", "punycode", "keywords", "gov", "display-brand",
                     "exec-freemail", "reply-freemail", "anchor-mismatch", "ip-link", "shortener",
                     "userinfo", "att-", "spf-", "dmarc-fail", "link-only", "lure-foreign-link")
SOFT_LURE_KEYS = {"promo", "urgency", "click", "signin_alert", "docshare"}

LURE_KEYS = {"kyc", "verify", "threat", "urgency", "payment_lure", "cashback", "signin_alert", "parcel",
             "click", "promo", "docshare", "survey", "lottery", "urgency+action", "threat+verify"}

URL_RE = re.compile(r"""https?://[^\s<>"'\)\]]+""", re.I)
SHORT_URL_RE = re.compile(
    r"""\b(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|cutt\.ly|rb\.gy|ow\.ly|shorturl\.at|t\.me|wa\.me)/[^\s<>"'\)\]]+""",
    re.I,
)
ANCHOR_DOMAIN_RE = re.compile(r"(?:https?://)?(?:www\.)?((?:[a-z0-9-]+\.)+[a-z]{2,})", re.I)


# =========================================================
# SMALL HELPERS
# =========================================================

def _header(msg, name):
    value = msg.get(name)
    return str(value).strip() if value is not None else None


def normalize_text(text):
    return re.sub(r"\s+", " ", (text or "").lower()).strip()


def _is_ip(host):
    return bool(re.fullmatch(r"\d{1,3}(?:\.\d{1,3}){3}", host or ""))


def registrable(domain):
    """example.com -> example.com ; mail.irctc.co.in -> irctc.co.in"""
    domain = (domain or "").lower().strip(".")
    if not domain or _is_ip(domain):
        return domain
    labels = domain.split(".")
    if len(labels) >= 3 and ".".join(labels[-2:]) in MULTI_SUFFIX:
        return ".".join(labels[-3:])
    return ".".join(labels[-2:]) if len(labels) >= 2 else domain


def extract_domain(value):
    if not value:
        return None
    m = re.search(r"[\w.+'-]+@([\w.-]+)", value)
    return m.group(1).lower().strip(".") if m else None


def extract_display_name(value):
    if value and "<" in value:
        return value.split("<", 1)[0].strip().strip('"')
    return ""


def _idna(domain):
    try:
        return domain.encode("ascii").decode("idna").lower()
    except Exception:
        return domain.lower()


def _variants(text):
    """Un-disguise a word: p4ypa1 -> paypal, micros0ft -> microsoft, cyrillic a -> a."""
    base = "".join(CONFUSABLES.get(c, c) for c in text.lower())
    leet = {"0": "o", "3": "e", "4": "a", "5": "s", "$": "s", "@": "a", "7": "t"}
    out = {base}
    for one in ("l", "i"):
        table = dict(leet, **{"1": one})
        v = "".join(table.get(c, c) for c in base)
        out.add(v)
        out.add(v.replace("rn", "m").replace("vv", "w"))
    return out


def _tokens(text):
    return [t for t in re.split(r"[^a-z0-9]+", text) if t]


def _brand_hits(text):
    """Which brands does this text (display name / domain part) mention or imitate?"""
    hits = set()
    for variant in _variants(text):
        toks = _tokens(variant)
        for brand, (aliases, _legit) in BRANDS.items():
            for alias in aliases:
                if alias in toks or (len(alias) >= 6 and any(alias in t for t in toks)):
                    hits.add(brand)
    return hits


def _host_of(url):
    try:
        p = urlparse(url if "://" in url else "http://" + url)
        return (p.hostname or "").lower().strip("."), p
    except Exception:
        return "", None


def _words(text):
    return re.findall(r"\w+", URL_RE.sub(" ", text or ""))


# =========================================================
# AUTHENTICATION
# =========================================================

def auth_status(auth: str, key: str):
    if not auth:
        return "UNKNOWN"
    matches = re.findall(rf"\b{re.escape(key)}\s*=\s*([a-zA-Z]+)", auth, re.I)
    if not matches:
        return "UNKNOWN"
    results = [m.upper() for m in matches]
    if key.lower() == "dkim":
        # several DKIM signatures are normal: one good signature is enough
        for r in ("PASS", "FAIL", "NEUTRAL"):
            if r in results:
                return r
        return results[0]
    return results[0]       # SPF / DMARC: first (own server's) result counts


def _auth_domains(auth):
    """Domains that SPF / DKIM / DMARC actually vouched for."""
    def last(pattern):
        m = re.search(pattern, auth or "", re.I)
        return registrable(m.group(1).split("@")[-1]) if m else None
    return {
        "spf": last(r"smtp\.mailfrom\s*=\s*\"?([^\s;\"]+)"),
        "dkim": last(r"header\.(?:d|i)\s*=\s*\"?@?([^\s;\"]+)"),
        "dmarc": last(r"header\.from\s*=\s*\"?([^\s;\"]+)"),
    }


# =========================================================
# PARSING
# =========================================================

def _part_text(part):
    try:
        return part.get_content()
    except Exception:
        payload = part.get_payload(decode=True) or b""
        try:
            return payload.decode(part.get_content_charset() or "utf-8", "replace")
        except LookupError:                       # unknown charset name
            return payload.decode("utf-8", "replace")


def extract_parts(msg):
    """Return (body_text, links[(href, anchor_text)], attachments[dict])."""
    plain, html_text, links, attachments = [], [], [], []
    for part in msg.walk():
        if part.is_multipart():
            continue
        ctype = part.get_content_type()
        fname = part.get_filename()
        if part.get_content_disposition() == "attachment" or fname:
            payload = b""
            try:
                payload = part.get_payload(decode=True) or b""
            except Exception:
                pass
            attachments.append({"filename": fname or "(unnamed)", "content_type": ctype, "size": len(payload)})
            continue
        if ctype == "text/plain":
            plain.append(str(_part_text(part)))
        elif ctype == "text/html":
            soup = BeautifulSoup(str(_part_text(part)), "html.parser")
            for tag in soup(["script", "style"]):
                tag.decompose()
            for a in soup.find_all("a"):
                href = (a.get("href") or "").strip()
                if href.lower().startswith(("http://", "https://")):
                    links.append((href, a.get_text(" ", strip=True)))
            html_text.append(soup.get_text(" ", strip=True))
    body = "\n".join(plain) if any(p.strip() for p in plain) else "\n".join(html_text)
    return body, links, attachments


def _collect_urls(text, links):
    found = []
    for m in URL_RE.findall(text or ""):
        found.append(m.rstrip(".,;:!?\"')"))
    for m in SHORT_URL_RE.findall(text or ""):
        found.append("http://" + m.rstrip(".,;:!?\"')"))
    anchors = {}
    for href, anchor in links:
        found.append(href)
        anchors.setdefault(href, anchor)
    return list(dict.fromkeys(found)), anchors


def parse_email(raw: bytes):
    """Backward-compatible helper: (msg, text, urls, auth_header)."""
    msg = BytesParser(policy=policy.default).parsebytes(raw)
    text, links, _ = extract_parts(msg)
    urls, _ = _collect_urls(text, links)
    return msg, text, urls, _header(msg, "Authentication-Results") or ""


# =========================================================
# DOMAIN + LINK ANALYSIS
# =========================================================

def domain_findings(domain, who):
    """Look-alike / disguise checks for one domain. Returns [(key, weight, detail)]."""
    out = []
    reg = registrable(domain)
    uni = _idna(domain)
    uni_reg = registrable(uni)
    labels = domain.split(".")

    if any(l.startswith("xn--") for l in labels):
        out.append(("punycode:" + reg, 8,
                    f"The {who} domain '{domain}' uses punycode (xn--), a trick for look-alike characters."))

    if reg.endswith(RESTRICTED_SUFFIXES):
        return out                      # restricted suffixes: only real banks / institutions can own them
    reg_label = uni_reg.split(".")[0]
    sub_part = uni[: -len(uni_reg)].strip(".") if uni.endswith(uni_reg) else ""
    for brand in _brand_hits(reg_label):
        if reg not in BRANDS[brand][1] and uni_reg not in BRANDS[brand][1]:
            out.append(("lookalike:" + reg, 10,
                        f"The {who} domain '{domain}' imitates {brand} but is not a {brand} domain."))
    for brand in _brand_hits(sub_part) if sub_part else []:
        if reg not in BRANDS[brand][1]:
            out.append(("subdomain-brand:" + reg, 12,
                        f"The {who} host '{domain}' puts '{brand}' in a sub-domain of an unrelated site ({reg})."))

    toks = _tokens(reg_label)
    sus = [t for t in toks if t in SUS_DOMAIN_WORDS]
    if len(sus) >= 2 or (sus and "-" in reg_label and who == "sender"):
        out.append(("keywords:" + reg, 4,
                    f"The {who} domain '{reg}' is stuffed with security/payment words ({', '.join(sorted(set(sus)))})."))
    if any(t in ("gov", "govt", "government") for t in toks) and not (
        reg.endswith(".gov.in") or reg.endswith(".nic.in") or reg.endswith(".gov")
    ):
        out.append(("gov:" + reg, 6, f"The {who} domain '{reg}' pretends to be a government site."))
    if reg.rsplit(".", 1)[-1] in RISKY_TLDS:
        out.append(("tld:" + reg, 3,
                    f"The {who} domain '{reg}' uses a TLD (.{reg.rsplit('.', 1)[-1]}) common in abuse."))
    if reg_label.count("-") >= 3:
        out.append(("hyphens:" + reg, 2, f"The {who} domain '{reg}' has many hyphens."))
    return out


def analyze_link(url, anchor):
    """Static link checks. Returns (findings[(key, weight, detail)], registrable_domain)."""
    findings = []
    host, parsed = _host_of(url)
    if not host:
        return findings, ""
    reg = registrable(host)

    if parsed is not None and parsed.username:
        findings.append(("userinfo", 10, "A link contains 'name@host' text that hides the real destination."))
    if _is_ip(host):
        findings.append(("ip-link", 12, "A link points to a raw IP address instead of a normal domain name."))
    elif reg in SHORTENERS or host in SHORTENERS:
        findings.append(("shortener", 6, f"A shortened link ({host}) hides where it really goes."))
    else:
        findings.extend(domain_findings(host, "link"))

    if anchor:
        m = ANCHOR_DOMAIN_RE.search(anchor)
        if m and registrable(m.group(1).lower()) != reg and not _is_ip(host):
            findings.append(("anchor-mismatch", 12,
                             f"A link shows '{m.group(1)}' but actually goes to '{host}'."))
    if len(url) > 250:
        findings.append(("long-url", 1, "A link is unusually long."))
    if parsed is not None and parsed.query and parsed.query.count("&") + 1 >= 8:
        findings.append(("many-params", 1, "A link has an unusually large number of parameters."))
    return findings, reg


def _url_class(verdict):
    v = str(verdict or "").upper()
    if "PHISH" in v or "MALICIOUS" in v:
        return "bad"
    if "SUSPICIOUS" in v:
        return "sus"
    if "UNKNOWN" in v or "INCONCLUSIVE" in v:
        return "unknown"
    if any(w in v for w in ("SAFE", "LEGIT", "ORIGINAL", "BENIGN", "GENUINE")):
        return "safe"
    return "unknown"


# =========================================================
# CONTENT ANALYSIS
# =========================================================

def _sentences(subject, body):
    chunks = [subject or ""] + re.split(r"(?<=[.!?\u0964])\s+|\n+", body or "")
    out = []
    for c in chunks:
        c = URL_RE.sub(" URL ", c)
        c = normalize_text(c)
        if c:
            out.append(c)
    return out


def scan_content(subject, body):
    """Return (signals, flags). signals = [(key, weight, name, detail)]."""
    sents = _sentences(subject, body)
    warn = [s for s in sents if WARNING_RE.search(s)]
    live = [s for s in sents if not WARNING_RE.search(s)]       # warnings never count as attacks
    full = " ".join(sents)
    sig, flags = [], {}

    def add(key, weight, name, detail):
        sig.append((key, weight, name, detail))
        flags[key] = True

    def both(a, b, pool):
        return any(a.search(s) and b.search(s) for s in pool)

    def anyhit(rx, pool):
        return any(rx.search(s) for s in pool)

    if both(SECRET_OBJ, ASK_VERB, live):
        add("credential", 24, "Credential request",
            "The email asks the reader to provide, confirm or send a password, OTP/PIN, card or ID details.")
    if both(BANK_OBJ, ASK_VERB, live) or anyhit(PAYMENT_REDIRECT, live):
        add("bank_details", 14, "Bank-detail request",
            "The email asks for bank details or asks you to pay into a new/changed bank account.")
    if anyhit(FEE_1, live) or anyhit(FEE_2, live):
        add("fee", 22, "Advance-fee request",
            "The email asks for a registration/processing/customs/delivery style fee - a classic scam pattern.")
    if anyhit(PAY_AMOUNT, live) and "fee" not in flags:
        add("pay_amount", 8, "Direct payment request", "The email tells the reader to pay or send a specific amount.")
    if anyhit(DEPOSIT_RE, live):
        add("deposit", 10, "Deposit request", "The email asks for an upfront deposit.")
    if both(GIFT_RE, GIFT_ACTION, live):
        add("gift", 28, "Gift-card request", "The email asks to buy or send gift cards / codes.")
    if anyhit(LOTTERY_RE, live):
        add("lottery", 12, "Prize / lottery lure", "The email claims you won something or were specially selected.")
    if anyhit(CASHBACK_RE, live):
        add("cashback", 8, "Refund / cashback lure", "The email dangles a refund, cashback or expiring points.")
    if any(THREAT_OBJ.search(s) and THREAT_VERB.search(s) for s in live) or anyhit(THREAT_HI, live):
        add("threat", 8, "Threat language",
            "The email threatens suspension, blocking, expiry or disconnection.")
    if anyhit(URGENCY_RE, live):
        add("urgency", 3, "Urgency", "The email pressures the reader to act quickly.")
    if both(VERIFY_VERB, VERIFY_OBJ, live) or anyhit(VERIFY_HI, live):
        add("verify", 6, "Verify / update request",
            "The email asks you to verify, update or confirm account or personal details.")
    if anyhit(CLICK_RE, live):
        add("click", 2, "Click-the-link prompt", "The email urges the reader to click a link.")
    if any(KYC_RE.search(s) and KYC_STATE.search(s) for s in live):
        add("kyc", 10, "KYC lure", "The email talks about pending/expired KYC - a very common Indian scam theme.")
    bec = [p for p in BEC_PATTERNS if anyhit(p, live)]
    if bec:
        add("bec", 14 + (6 if len(bec) >= 2 else 0), "Executive / payment-fraud pattern",
            "The email uses wording typical of CEO or wire-transfer fraud (secrecy, 'do not call', urgent transfer).")
    if anyhit(TECH_SUPPORT_1, live) or (anyhit(TECH_SUPPORT_2, live) and re.search(r"\bvirus\b", full)):
        add("techsupport", 14, "Tech-support scam", "The email claims your device is infected and asks you to call a number.")
    good = [p for p in TOO_GOOD if p.search(full)]
    if good:
        add("toogood", 10 + (5 if len(good) >= 3 else 0), "Too-good-to-be-true offer",
            "The email promises guaranteed returns, easy income, loans without documents or off-platform chats.")
    if anyhit(ROMANCE_RE, live):
        add("romance", 10, "Unsolicited personal outreach", "The email looks like an unsolicited 'get to know you' approach.")
    if both(SURVEY_RE, SURVEY_ACTION, live):
        add("survey", 8, "Survey / voucher bait", "The email offers a voucher or reward for a survey.")
    if anyhit(PARCEL_RE, live):
        add("parcel", 8, "Delivery-problem lure", "The email claims a parcel is held or a delivery failed.")
    if anyhit(PAYMENT_LURE, live):
        add("payment_lure", 10, "Payment-problem lure", "The email claims a payment failed or an invoice is overdue.")
    if anyhit(SIGNIN_ALERT, live):
        add("signin_alert", 4, "Security-alert claim", "The email claims suspicious or new sign-in activity.")
    if anyhit(PASSWORD_RESET, live):
        add("pwreset", 0, "Password-reset notice", "The email is a password-reset style notice.")
    if anyhit(DOC_SHARE, live):
        add("docshare", 4, "Document-share notice", "The email says a document was shared with you.")
    if anyhit(ENABLE_CONTENT, live):
        add("enable_content", 10, "'Enable content' prompt", "The email asks you to enable macros/content to view something.")
    if anyhit(REPLY_BAIT, live) and "credential" not in flags:
        add("reply_bait", 4, "Reply bait", "The email invites a reply with details or a 'YES'.")
    if anyhit(PROMO_RE, live) and "unsubscribe" not in full:
        add("promo", 6, "Spammy promotion", "Aggressive promotion with no unsubscribe option.")
    if warn:
        flags["has_warning"] = True

    # combos: several weak signals together are stronger than alone
    pressure_targets = ("credential", "threat", "verify", "fee", "payment_lure", "kyc", "cashback", "lottery")
    if flags.get("urgency") and any(flags.get(k) for k in pressure_targets):
        sig.append(("urgency+action", 5, "Pressure + action",
                    "Urgency is combined with a request to act (verify, pay or reveal details)."))
    if flags.get("threat") and flags.get("verify"):
        sig.append(("threat+verify", 8, "Threat + verification",
                    "A threat (blocking/closing) is combined with a request to verify details - classic phishing."))
    flags["_lure_context"] = any(flags.get(k) for k in
                                 ("signin_alert", "pwreset", "docshare", "parcel", "payment_lure", "cashback"))
    return sig, flags


# =========================================================
# MAIN ANALYSIS
# =========================================================

async def analyze_email(raw: bytes, max_urls: int = 5):
    try:
        msg = BytesParser(policy=policy.default).parsebytes(raw)
        body, links, attachments = extract_parts(msg)
        urls, anchors = _collect_urls(body, links)

        sender = _header(msg, "From")
        reply_to = _header(msg, "Reply-To")
        subject = _header(msg, "Subject")
        auth_header = " ; ".join(str(v) for v in (msg.get_all("Authentication-Results") or []))
        if not auth_header.strip():
            auth_header = " ; ".join(str(v) for v in (msg.get_all("ARC-Authentication-Results") or []))
        recv_spf = _header(msg, "Received-SPF")
        if recv_spf and "spf=" not in auth_header.lower():
            auth_header += " ; spf=" + recv_spf.split()[0].lower()
        message_id = _header(msg, "Message-ID")

        spf = auth_status(auth_header, "spf")
        dkim = auth_status(auth_header, "dkim")
        dmarc = auth_status(auth_header, "dmarc")
        auth_block = {"spf": spf, "dkim": dkim, "dmarc": dmarc}

        base_info = {
            "success": True, "source": SOURCE, "subject": subject, "sender": sender,
            "reply_to": reply_to, "authentication": auth_block, "error": None,
        }

        content_words = len(_words(f"{subject or ''} {body or ''}"))
        body_words = len(_words(body))

        # nothing to analyse at all
        if not (subject or "").strip() and not (body or "").strip() and not urls and not attachments:
            return {**base_info, "verdict": V_UNKNOWN, "risk_score": 0, "extracted_urls": [],
                    "indicators": [], "attachments": [],
                    "reasons": ["The email does not contain enough usable content for reliable classification."]}

        indicators, found = [], {}          # found: key -> (weight, name, detail)
        unknown_reasons = []
        content_only_safe = False

        def add(key, weight, name, detail, status=None):
            if key in found:
                return
            found[key] = (weight, name, detail)
            indicators.append({
                "name": name,
                "status": status or ("HIGH RISK" if weight >= 20 else "RISK"),
                "detail": detail, "weight": weight,
            })

        def note(name, status, detail):
            indicators.append({"name": name, "status": status, "detail": detail, "weight": 0})

        # ---------- A. sender identity ----------
        sender_domain = extract_domain(sender)
        sender_reg = registrable(sender_domain) if sender_domain else ""
        display = extract_display_name(sender or "")
        local = (re.match(r"\s*(?:.*<)?\s*([^@<\s]+)@", sender or "") or [None, ""])[1]

        if sender_domain:
            for key, w, d in domain_findings(sender_domain, "sender"):
                add(key, w, "Sender domain", d)
        flagged_regs = {k.split(":", 1)[1] for k in found if ":" in k}

        if display and sender_reg and sender_reg not in flagged_regs and not sender_reg.endswith(RESTRICTED_SUFFIXES):
            for brand in _brand_hits(display):
                if sender_reg not in BRANDS[brand][1]:
                    add("display-brand", 10, "Display-name impersonation",
                        f"The display name claims '{brand}' but the address is on '{sender_reg}'.")
                    break
        if sender_reg in FREEMAIL:
            idents = set(_tokens(normalize_text(display))) | set(_tokens(normalize_text(local)))
            hit = idents & EXEC_WORDS
            if hit:
                add("exec-freemail", 8, "Role impersonation",
                    f"A role/title ({', '.join(sorted(hit))}) is used with a free e-mail address ({sender_reg}).")

        reply_reg = registrable(extract_domain(reply_to)) if extract_domain(reply_to) else ""
        if sender_reg and reply_reg and sender_reg != reply_reg:
            add("reply-mismatch", 5, "Reply-To mismatch",
                f"Replies would go to '{reply_reg}', not to the sender domain '{sender_reg}'.")
            if reply_reg in FREEMAIL and sender_reg not in FREEMAIL:
                add("reply-freemail", 3, "Reply-To free mailbox",
                    "Replies are redirected to a free mailbox while the sender looks like an organisation.")
        else:
            note("Reply-To relationship", "PASS", "No Reply-To domain mismatch was found.")

        mid_dom = extract_domain(message_id or "")
        if mid_dom and sender_reg and registrable(mid_dom) != sender_reg:
            add("msgid-mismatch", 4, "Message-ID mismatch",
                "The Message-ID was generated by a different domain than the From address.")

        # ---------- B. authentication ----------
        adom = _auth_domains(auth_header)
        spf_aligned = spf == "PASS" and adom["spf"] == sender_reg
        dkim_aligned = dkim == "PASS" and adom["dkim"] == sender_reg
        verified = dmarc == "PASS" or spf_aligned or dkim_aligned

        if spf == "FAIL":
            add("spf-fail", 6, "SPF", "SPF failed: the sending server is not allowed to send for this domain.")
        elif spf == "SOFTFAIL":
            add("spf-softfail", 4, "SPF", "SPF softfail: the sending server is probably not authorised.")
        else:
            note("SPF", "PASS" if spf == "PASS" else "UNKNOWN",
                 "SPF passed." if spf == "PASS" else "No usable SPF result was present.")
        if dmarc == "FAIL":
            add("dmarc-fail", 8, "DMARC", "DMARC failed: the From address is not aligned with authenticated senders.")
        else:
            note("DMARC", "PASS" if dmarc == "PASS" else "UNKNOWN",
                 "DMARC passed." if dmarc == "PASS" else "No usable DMARC result was present.")
        if dkim == "FAIL":
            add("dkim-fail", 2, "DKIM", "DKIM signature failed (weak signal on its own).")
        else:
            note("DKIM", "PASS" if dkim == "PASS" else "UNKNOWN",
                 "DKIM signature is valid." if dkim == "PASS" else "No usable DKIM result was present.")
        if not auth_header:
            unknown_reasons.append("No Authentication-Results header, so the sender could not be verified.")
        elif not verified:
            unknown_reasons.append("SPF/DKIM/DMARC did not verify the From domain.")

        # ---------- C. links (static) ----------
        link_info = []
        seen_regs = set(flagged_regs)
        for url in urls:
            fnd, reg = analyze_link(url, anchors.get(url, ""))
            fnd = [f for f in fnd if not (":" in f[0] and f[0].split(":", 1)[1] in seen_regs)]
            seen_regs.add(reg)
            link_info.append({"url": url, "reg": reg, "findings": fnd, "static": sum(f[1] for f in fnd)})
            for key, w, d in fnd:
                add(key, w, "Link analysis", d)

        has_shortener = "shortener" in found
        # domains that officially belong to the same brand as the sender (exact list, not guessing)
        family = {sender_reg}
        for _aliases, legit in BRANDS.values():
            if sender_reg in legit:
                family |= legit
        brand_sender = any(sender_reg in legit for _a, legit in BRANDS.values())
        brand_verified = brand_sender and verified
        foreign_links = [li for li in link_info if li["reg"] and li["reg"] not in family]
        same_domain_links = bool(urls) and not foreign_links

        # ---------- D. attachments ----------
        for att in attachments:
            name = att["filename"].lower()
            ext = "." + name.rsplit(".", 1)[-1] if "." in name else ""
            if DOUBLE_EXT_RE.search(name):
                add("att-double:" + name, 30, "Attachment", f"'{att['filename']}' uses a double extension to disguise its real type.")
            elif ext in HIGH_RISK_EXT:
                add("att-exec:" + name, 30, "Attachment", f"'{att['filename']}' is an executable/script file.")
            elif ext in MACRO_EXT:
                add("att-macro:" + name, 10, "Attachment", f"'{att['filename']}' is a macro-enabled Office file.")
            elif ext in HTML_EXT:
                add("att-html:" + name, 10, "Attachment",
                    f"'{att['filename']}' is an HTML attachment - often used as a fake login page.")
            elif ext in ARCHIVE_EXT:
                add("att-archive:" + name, 5, "Attachment", f"'{att['filename']}' is an archive that can hide files from scanners.")
        non_image_att = [a for a in attachments if ("." + a["filename"].lower().rsplit(".", 1)[-1]) not in HARMLESS_EXT]
        if non_image_att and body_words <= 8:
            add("att-minimal", 3, "Attachment with little context",
                "The email has an attachment but almost no explanation.")
            unknown_reasons.append("The email relies on an attachment that cannot be inspected.")

        # ---------- E. language ----------
        signals, flags = scan_content(subject, body)
        identity_flagged = any(k.startswith(IDENTITY_PREFIXES) for k in found)
        for key, w, name, detail in signals:
            if brand_verified and key in LURE_KEYS:
                # a DMARC-verified message from the brand's real domain may legitimately use
                # words like KYC/verify/urgent: soften these signals (never credential/fee/gift)
                w = int(w * 0.4)
            elif verified and not identity_flagged and key in SOFT_LURE_KEYS:
                w = int(w * 0.5)       # ordinary marketing / notification wording from a verified sender
            add("txt-" + key, w, name, detail)
        if flags.get("has_warning"):
            note("Security warning context", "INFO",
                 "The email warns the reader not to share OTP/passwords (this does NOT lower the risk).")

        # lure + link to somebody else's domain
        if flags.get("_lure_context") and foreign_links and not brand_sender:
            add("lure-foreign-link", 8, "Lure with unrelated link",
                "A security/payment/document notice points to a domain unrelated to the sender.")
        elif [li for li in foreign_links if li["reg"] not in KNOWN_LINK_DOMAINS]:
            add("foreign-link", 3, "Link to another domain",
                "Links go to a domain different from the sender's own domain.")
        if urls and body_words <= 6 and (has_shortener or not verified):
            add("link-only", 5, "Link-only message", "The message is little more than a link.")

        # ---------- URL module (your existing intelligence) ----------
        ranked = sorted(link_info, key=lambda li: -li["static"])
        url_results, any_bad, any_sus = [], False, False
        checked = {}
        for li in ranked[:max_urls]:
            url = li["url"]
            try:
                res = await analyze_url_input(url)
                v = res.get("verdict", V_UNKNOWN)
                checked[url] = _url_class(v)
                url_results.append({"url": url, "verdict": v, "risk_score": res.get("risk_score", 0),
                                    "source": res.get("source", "Unknown"), "reasons": (res.get("reasons") or [])[:2]})
                if checked[url] == "bad":
                    any_bad = True
                    add("urlmod-bad:" + url, 40, "URL module",
                        "A contained URL was classified as phishing/malicious by the URL analysis module.")
                elif checked[url] == "sus":
                    any_sus = True
                    own = li["reg"] in family or li["reg"] in KNOWN_LINK_DOMAINS
                    if verified and own and not identity_flagged:
                        # the URL module's heuristics are noisy on a verified sender's OWN domain
                        # (words like login/account/track are normal there): record, do not punish
                        indicators.append({"name": "URL module", "status": "INFO", "weight": 0,
                                           "detail": "URL module marked a link on the sender's own verified domain "
                                                     "as suspicious; ignored because the sender is verified."})
                    else:
                        add("urlmod-sus:" + url, 6, "URL module", "A contained URL was classified as suspicious.")
            except Exception as exc:
                url_results.append({"url": url, "verdict": V_UNKNOWN, "risk_score": 0,
                                    "source": "Unavailable", "reasons": [str(exc)]})
        for li in ranked[max_urls:]:
            url_results.append({"url": li["url"], "verdict": V_UNKNOWN, "risk_score": 0,
                                "source": "Not checked (link limit)", "reasons": []})

        # ---------- decision ----------
        risk = min(100, sum(w for w, _, _ in found.values()))

        links_trusted = (not urls) or all(
            (li["reg"] in family or li["reg"] in KNOWN_LINK_DOMAINS or checked.get(li["url"]) == "safe")
            and not li["findings"]
            for li in link_info
        )
        # identity / link / attachment red flags (even weak ones) mean we must not say SAFE
        blocks_safe = any(
            w >= 3 for k, (w, _n, _d) in found.items() if k.startswith(IDENTITY_PREFIXES)
        ) or any(k.startswith(("tld:", "hyphens:")) for k in found) and not verified
        enough_text = content_words >= MIN_WORDS_FOR_SAFE
        if not enough_text:
            unknown_reasons.append("Too little readable text to judge.")
        if urls and not links_trusted:
            unknown_reasons.append("Some links go to domains that could not be verified.")

        if any_bad or risk >= PHISHING_MIN:
            verdict = V_PHISH
        elif risk >= SUSPICIOUS_MIN:
            verdict = V_SUSP
        elif (verified or not REQUIRE_AUTH_FOR_SAFE) and enough_text and links_trusted and not blocks_safe:
            verdict = V_SAFE
        elif (ALLOW_CONTENT_ONLY_SAFE and not auth_header.strip() and risk == 0 and not blocks_safe
              and not urls and not non_image_att and content_words >= CONTENT_ONLY_MIN_WORDS):
            verdict = V_SAFE
            content_only_safe = True
        else:
            verdict = V_UNKNOWN

        # ---------- reasons ----------
        ordered = sorted(found.values(), key=lambda t: -t[0])
        reasons = []
        for w, _, d in ordered:
            if w > 0 and d not in reasons:
                reasons.append(d)
        if verdict == V_SAFE and content_only_safe:
            reasons.insert(0, "No authentication headers were available, so this verdict rests on the content only: "
                              "no links or attachments and no phishing indicators were found.")
        elif verdict == V_SAFE:
            reasons.insert(0, "The sender is verified by email authentication, links stay on trusted domains, "
                              "and no phishing indicators were found.")
        elif verdict == V_UNKNOWN:
            for r in unknown_reasons:
                if r not in reasons:
                    reasons.append(r)
            if blocks_safe:
                unknown_reasons.append("Some identity/link/attachment warning signs prevent calling it safe.")
                for r in unknown_reasons[-1:]:
                    if r not in reasons:
                        reasons.append(r)
            if not reasons:
                reasons.append("There was not enough evidence to make a reliable classification.")
            reasons.insert(0, "No strong phishing indicators were found, but there is also not enough "
                              "positive evidence to call this email safe.")

        return {
            **base_info,
            "verdict": verdict,
            "risk_score": risk,
            "extracted_urls": url_results,
            "attachments": attachments,
            "indicators": indicators,
            "reasons": reasons[:8],
        }

    except Exception as exc:
        return {
            "success": False, "verdict": V_UNKNOWN, "risk_score": 0, "source": SOURCE,
            "subject": None, "sender": None, "reply_to": None,
            "authentication": {"spf": "UNKNOWN", "dkim": "UNKNOWN", "dmarc": "UNKNOWN"},
            "extracted_urls": [], "indicators": [],
            "reasons": ["Email analysis could not be completed safely."], "error": str(exc),
        }