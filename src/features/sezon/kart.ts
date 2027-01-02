import { harfPayi } from "./FlexYazi";
import { kartSayilari, SEZON, type SezonOzeti } from "./sezon";

const G = 1080, Y = 1920, KENAR = 90;
const MOR = "#1c1440", SARI = "#ffb238", PEMBE = "#d6277f", KREM = "#fff3dc";
const YAZI = '"Bricolage Grotesque Variable", system-ui, sans-serif';

/**
 * Instagram hikâyesi boyunda kart. Instagram üstte ve altta kendi düğmelerini gösterir;
 * okunması gereken her şey 250 ile 1600 pikselin arasındadır.
 */
export async function kartCiz(ad: string, o: SezonOzeti, netGoster: boolean): Promise<File> {
  await document.fonts.load(`800 100px ${YAZI}`, "AĞİŞ");
  const tuval = document.createElement("canvas");
  tuval.width = G; tuval.height = Y;
  const c = tuval.getContext("2d")!;
  const font = (boy: number, kalin = 800) => { c.font = `${kalin} ${boy}px ${YAZI}`; };
  /** Yazıyı verilen ene sığana kadar küçültür. */
  const yaz = (s: string, x: number, y: number, boy: number, renk: string, en = G - 2 * KENAR, kalin = 800) => {
    font(boy, kalin);
    const w = c.measureText(s).width;
    if (w > en) font((boy * en) / w, kalin);
    c.fillStyle = renk;
    c.fillText(s, x, y);
  };
  const esnet = (s: string, x: number, y: number, en: number, boy: number, renk: string) => {
    const { ust, alt } = harfPayi(s);
    font(100);
    c.save();
    c.translate(x, y);
    c.scale(en / c.measureText(s).width, boy / (100 * (ust + alt)));
    c.fillStyle = renk;
    c.fillText(s, 0, 100 * ust);
    c.restore();
  };

  c.fillStyle = SARI; c.fillRect(0, 0, G, Y);
  const marka = SEZON.ad.toLocaleUpperCase("tr");
  let y = 70;
  for (const [boy, renk] of [[46, KREM], [92, KREM], [300, PEMBE]] as const) { esnet(marka, KENAR, y, G - 2 * KENAR, boy, renk); y += boy + 28; }
  yaz(SEZON.slogan, KENAR, y + 38, 46, MOR, 640);
  c.textAlign = "right"; yaz(String(SEZON.yil), G - KENAR, y + 38, 46, MOR); c.textAlign = "left";

  c.fillStyle = MOR;
  c.beginPath(); c.roundRect(KENAR - 30, 740, G - 2 * KENAR + 60, 880, 56); c.fill();
  const ic = KENAR + 30, icEn = G - 2 * ic;
  yaz(ad, ic, 850, 64, KREM, icEn);
  esnet(o.unvan.ad.toLocaleUpperCase("tr"), ic, 890, icEn, 190, SARI);

  const sayilar = kartSayilari(o, netGoster);
  if (sayilar.length) {
    sayilar.forEach((s, i) => {
      // Tek kalan son sayı satırın tamamını kullanır.
      const x = ic + (i % 2) * (icEn / 2 + 15), en = icEn / 2 - 15, yy = 1290 + Math.floor(i / 2) * 205;
      yaz(s.deger, x, yy, 132, "#fff", en);
      yaz(s.ad, x, yy + 48, 38, "#d9cfff", en, 600);
    });
  } else {
    yaz(`${SEZON.yil} fragmandı.`, ic, 1260, 84, "#fff", icEn);
    yaz(`Asıl film ${SEZON.yil + 1}'de.`, ic, 1360, 84, "#fff", icEn);
    yaz("Başrol hazır, kamera kayıtta.", ic, 1450, 44, "#d9cfff", icEn, 600);
  }
  c.textAlign = "center";
  yaz("koclukpaneli.app", G / 2, 1710, 50, MOR);

  const veri = await new Promise<Blob | null>((tamam) => tuval.toBlob(tamam, "image/png"));
  if (!veri) throw new Error("Kart hazırlanamadı.");
  return new File([veri], `${SEZON.ad.toLowerCase()}-${SEZON.yil}.png`, { type: "image/png" });
}
