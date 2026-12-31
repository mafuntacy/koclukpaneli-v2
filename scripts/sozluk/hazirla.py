"""public/sozluk dosyalarını üretir: her harf için {"kelime": "anlam 1, anlam 2"}.

Kaynak: @langle/en-tr (CC BY-SA 4.0). Kullanım:
  npm pack @langle/en-tr && tar xzf langle-en-tr-*.tgz && python3 scripts/sozluk/hazirla.py package
"""
import json, pathlib, re, sys

kaynak = pathlib.Path(sys.argv[1])
hedef = pathlib.Path(__file__).resolve().parents[2] / "public" / "sozluk"
veri = {}
for ad in ("dict-1.json", "dict-2.json"):
    veri.update(json.loads((kaynak / ad).read_text("utf-8")))

def anlam(satirlar):
    """En çok üç kısa karşılık; uzun tanımlar yalnızca başka karşılık yoksa alınır."""
    kisa, uzun = [], []
    for s in satirlar:
        for p in re.split(r"[,;]\s*", re.sub(r"\s*\([^)]*\)", "", s[1])):
            p = p.strip(" .")
            if p and p not in kisa:
                (kisa if len(p) <= 32 else uzun).append(p)
    # İlk anlamdan en çok iki, sonraki anlamlardan birer karşılık öne alınır.
    ilk = [p.strip(" .") for p in re.split(r"[,;]\s*", re.sub(r"\s*\([^)]*\)", "", satirlar[0][1])) if p.strip(" .") in kisa][:2]
    digerleri = [p for s in satirlar[1:] for p in [re.split(r"[,;]\s*", re.sub(r"\s*\([^)]*\)", "", s[1]))[0].strip(" .")] if p in kisa and p not in ilk]
    secilen = list(dict.fromkeys(ilk + digerleri + kisa))[:3]
    return ", ".join(secilen) or uzun[0][:150]

harfler = {}
for kelime, kayit in veri.items():
    k = kelime.lower().strip()
    if not re.match(r"^[a-z][a-z' .-]*$", k) or len(k) > 60 or not kayit[0]:
        continue
    # "go fiilinin geçmiş zaman kipi" yerine asıl fiilin anlamı yazılır.
    kok = re.match(r"^([a-z]+(?: [a-z]+)*)(?:'\w+)? (?:fiilinin|sözcüğünün|kelimesinin)\b", kayit[0][0][1])
    if kok and veri.get(kok[1]):
        kayit = veri[kok[1]]
    try:
        harfler.setdefault(k[0], {}).setdefault(k, anlam(kayit[0]))
    except IndexError:
        pass
hedef.mkdir(parents=True, exist_ok=True)
for harf, sozler in sorted(harfler.items()):
    (hedef / f"{harf}.json").write_text(json.dumps(sozler, ensure_ascii=False, separators=(",", ":"), sort_keys=True), "utf-8")
print(sum(len(s) for s in harfler.values()), "kelime")
