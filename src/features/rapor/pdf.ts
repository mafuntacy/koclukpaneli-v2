// Yalnızca PDF istenince yüklenir: kitaplık ve yazı tipi büyüktür.
import { jsPDF } from "jspdf";
import autoTable, { type UserOptions } from "jspdf-autotable";
import kalinAdresi from "@/assets/NotoSans-Bold.ttf?url";
import normalAdresi from "@/assets/NotoSans-Regular.ttf?url";
import { TUR_ADI } from "@/features/denemeler/bolumler";
import { denemeNeti, netFarki, netYaz, type Deneme } from "@/features/denemeler/sonuc";
import { sinavAdi, sinifAdi, type Ogrenci } from "@/features/ogrenciler/sinavlar";
import { gorevOzeti, type Gorev, type Plan } from "@/features/program/program";
import { bugun, gunAyYaz, gunYaz, tarihYaz } from "@/lib/tarih";
import { ayOrtalamalari, dersOzeti, netEgilimi, oncekiAyAdi, raporOzeti, sureYaz, type Aralik, type Rapor } from "./rapor";

const KOYU: [number, number, number] = [11, 58, 69], ANA: [number, number, number] = [15, 118, 110], SOLUK: [number, number, number] = [95, 112, 117];
const KENAR = 14, EN = 210, IC = EN - 2 * KENAR;

/** Yazı tipinde olmayan işaretler (emoji gibi) boş kutu çıkmasın. */
const temiz = (s: string) => s.normalize("NFC").replace(/[^ -~\u00a0-\u00ffĞğİıŞş–—‘’“”•…₺−]/gu, "").trim();

async function base64(adres: string): Promise<string> {
  const yanit = await fetch(adres);
  if (!yanit.ok) throw new Error("PDF hazırlanamadı, bağlantını kontrol et.");
  return btoa(Array.from(new Uint8Array(await yanit.arrayBuffer()), (b) => String.fromCharCode(b)).join(""));
}

async function belge(): Promise<jsPDF> {
  const [normal, kalin] = await Promise.all([base64(normalAdresi), base64(kalinAdresi)]);
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  for (const [veri, stil] of [[normal, "normal"], [kalin, "bold"]] as const) {
    doc.addFileToVFS(`Noto-${stil}.ttf`, veri);
    doc.addFont(`Noto-${stil}.ttf`, "Noto", stil);
  }
  doc.setFont("Noto", "normal");
  return doc;
}

function yaz(doc: jsPDF, metin: string, x: number, y: number, boy: number, renk: [number, number, number], kalin = false, hiza: "left" | "right" | "center" = "left") {
  doc.setFont("Noto", kalin ? "bold" : "normal").setFontSize(boy).setTextColor(...renk).text(temiz(metin), x, y, { align: hiza });
}

function baslik(doc: jsPDF, ad: string, alt: string, sag: string): number {
  doc.setFillColor(...KOYU).rect(0, 0, EN, 30, "F");
  const [ilk = ""] = doc.setFont("Noto", "bold").setFontSize(17).splitTextToSize(temiz(ad), 118) as string[];
  yaz(doc, ilk, KENAR, 14, 17, [255, 255, 255], true);
  yaz(doc, alt, KENAR, 21.5, 10, [205, 222, 224]);
  yaz(doc, "Koçluk Paneli", EN - KENAR, 14, 10, [255, 255, 255], true, "right");
  yaz(doc, sag, EN - KENAR, 21.5, 10, [205, 222, 224], false, "right");
  return 38;
}

const sonY = (doc: jsPDF) => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

function tablo(doc: jsPDF, y: number, ad: string, basliklar: string[], satirlar: (string | number)[][], ek: UserOptions = {}): number {
  // Başlık sayfa sonunda tablosundan kopmasın.
  if (y > 262) { doc.addPage(); y = 18; }
  yaz(doc, ad, KENAR, y, 11.5, KOYU, true);
  autoTable(doc, {
    startY: y + 2.5, margin: { left: KENAR, right: KENAR, top: 16, bottom: 16 }, theme: "striped",
    styles: { font: "Noto", fontSize: 8.5, cellPadding: 1.8, textColor: [35, 50, 55] }, headStyles: { fillColor: ANA, textColor: 255, fontStyle: "bold" }, alternateRowStyles: { fillColor: [245, 248, 247] },
    head: [basliklar], body: satirlar.map((s) => s.map((h) => temiz(String(h)))), rowPageBreak: "avoid", ...ek,
  });
  return sonY(doc) + 9;
}

function kutular(doc: jsPDF, y: number, liste: [string, string][]): number {
  const w = (IC - (liste.length - 1) * 3) / liste.length;
  liste.forEach(([deger, ad], i) => {
    const x = KENAR + i * (w + 3);
    doc.setFillColor(238, 245, 243).roundedRect(x, y, w, 17, 2.5, 2.5, "F");
    yaz(doc, deger, x + w / 2, y + 7.8, 12, KOYU, true, "center");
    yaz(doc, ad, x + w / 2, y + 13.2, 7.5, SOLUK, false, "center");
  });
  return y + 26;
}

/** Tek serilik net çizgisi: uçlardaki ve en yüksekteki değer yazılır. */
function netCizgisi(doc: jsPDF, y: number, e: NonNullable<ReturnType<typeof netEgilimi>>): number {
  const H = 30;
  if (y + H + 16 > 281) { doc.addPage(); y = 18; }
  yaz(doc, `${TUR_ADI[e.tur]} netleri`, KENAR, y, 11.5, KOYU, true);
  const netler = e.noktalar.map((n) => n.net), enAz = Math.min(...netler), enCok = Math.max(...netler), pay = Math.max(1, (enCok - enAz) * 0.15);
  const X = (i: number) => KENAR + 6 + (i / (netler.length - 1)) * (IC - 12), Y = (n: number) => y + 8 + H - ((n - enAz + pay) / (enCok - enAz + 2 * pay)) * H;
  doc.setDrawColor(222, 230, 229).setLineWidth(0.2).line(KENAR, y + 8 + H, EN - KENAR, y + 8 + H);
  doc.setDrawColor(...ANA).setLineWidth(0.7);
  for (let i = 1; i < netler.length; i++) doc.line(X(i - 1), Y(netler[i - 1]!), X(i), Y(netler[i]!));
  const etiketli = new Set([0, netler.length - 1, netler.indexOf(enCok)]);
  e.noktalar.forEach((n, i) => {
    doc.setFillColor(...ANA).setDrawColor(255, 255, 255).setLineWidth(0.5).circle(X(i), Y(n.net), 1.5, "FD");
    if (!etiketli.has(i)) return;
    yaz(doc, netYaz(n.net), X(i), Y(n.net) - 3, 8.5, KOYU, true, "center");
    yaz(doc, gunAyYaz(n.tarih), X(i), y + H + 12.5, 7.5, SOLUK, false, i === 0 ? "left" : i === netler.length - 1 ? "right" : "center");
  });
  return y + H + 22;
}

const RAPOR_ADI = { hafta: "Haftalık rapor", ay: "Aylık rapor", donem: "Dönem karnesi" } as const;

function raporSayfasi(doc: jsPDF, r: Rapor, a: Aralik) {
  const o = raporOzeti(r, a);
  let y = baslik(doc, r.ogrenci.full_name, [r.ogrenci.grade && sinifAdi(r.ogrenci.grade), sinavAdi(r.ogrenci.exam_type)].filter(Boolean).join(", "), `${RAPOR_ADI[a.tur]}, ${a.ad}`);
  y = kutular(doc, y, [
    [String(o.soru), "çözülen soru"], [sureYaz(o.dakika), "kaydedilen süre"], [o.uyum === null ? "-" : `%${o.uyum}`, o.gorev ? `program (${o.biten}/${o.gorev})` : "program yok"],
    [o.odev ? `${o.teslim}/${o.odev}` : "-", "teslim edilen ödev"], [String(o.deneme), "deneme"],
  ]);
  const egilim = netEgilimi(r.denemeler);
  if (egilim) y = netCizgisi(doc, y, egilim);

  const ortalar = a.tur === "ay" ? ayOrtalamalari(r, a) : [];
  if (ortalar.length)
    y = tablo(doc, y, "Deneme ortalamaları", ["Tür", "Deneme", "Ortalama net", `${oncekiAyAdi(a)} ortalaması`, "Fark"], ortalar.map((x) => {
      const fark = x.onceki === null ? null : Math.round((x.ort - x.onceki) * 10) / 10;
      return [TUR_ADI[x.tur], x.adet, netYaz(x.ort), x.onceki === null ? "" : netYaz(x.onceki), fark === null ? "" : `${fark > 0 ? "+" : ""}${netYaz(fark)}`];
    }));

  const yeniden = [...r.denemeler].reverse() as Deneme[];
  const donemde = yeniden.map((d, i) => ({ d, i })).filter(({ d }) => d.exam_date >= a.bas);
  if (donemde.length)
    y = tablo(doc, y, "Denemeler", ["Tarih", "Tür", "Deneme", "Net", "Öncekine göre"], donemde.map(({ d, i }) => {
      const fark = netFarki(yeniden, i);
      return [tarihYaz(d.exam_date), TUR_ADI[d.kind], d.name, netYaz(denemeNeti(d)), fark === null ? "" : `${fark > 0 ? "+" : ""}${netYaz(fark)}`];
    }));
  const dersler = dersOzeti(r);
  if (dersler.length) y = tablo(doc, y, "Dersler", ["Ders", "Çözülen soru", "Süre", "Biten görev"], dersler.map((d) => [d.ders, d.soru, d.dakika ? sureYaz(d.dakika) : "", d.gorev ? `${d.biten}/${d.gorev}` : ""]));
  if (a.tur === "hafta" && r.gorevler.length)
    y = tablo(doc, y, "Görevler", ["Gün", "Görev", "Soru", "Süre", "Durum"], r.gorevler.map((g) => [gunAyYaz(g.task_date), `${g.subject}: ${g.topic}`, g.solved || "", g.minutes ? `${g.minutes} dk` : "", g.completed ? "Yapıldı" : g.task_date < bugun() ? "Yapılmadı" : "Bekliyor"]), { columnStyles: { 0: { cellWidth: 26 } } });
  if (r.odevler.length)
    y = tablo(doc, y, "Ödevler", ["Son gün", "Ödev", "Hedef", "Çözülen", "Durum"], r.odevler.map((h) => [gunAyYaz(h.due_date), `${h.subject}: ${h.topic}`, h.target_count ?? "", h.submitted_at ? h.solved ?? "" : "", h.submitted_at ? "Teslim edildi" : h.due_date < bugun() ? "Teslim edilmedi" : "Bekliyor"]), { columnStyles: { 0: { cellWidth: 26 } } });
  if (!r.gorevler.length && !r.odevler.length && !donemde.length) yaz(doc, "Bu dönemde kayıtlı çalışma yok.", KENAR, y, 10, SOLUK);
}

function bitir(doc: jsPDF, ad: string): File {
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); yaz(doc, `${tarihYaz(bugun())} tarihinde hazırlandı`, KENAR, 290, 7.5, SOLUK); yaz(doc, `${i} / ${n}`, EN - KENAR, 290, 7.5, SOLUK, false, "right"); }
  return new File([doc.output("blob")], `${ad.replace(/[\\/:*?"<>|]/g, " ")}.pdf`, { type: "application/pdf" });
}

/** Her öğrenci yeni sayfada başlar. */
export async function raporPdf(raporlar: Rapor[], a: Aralik): Promise<File> {
  const doc = await belge();
  raporlar.forEach((r, i) => { if (i) doc.addPage(); raporSayfasi(doc, r, a); });
  return bitir(doc, `${raporlar.length === 1 ? raporlar[0]!.ogrenci.full_name : `${raporlar.length} öğrenci`} - ${RAPOR_ADI[a.tur].toLocaleLowerCase("tr")} ${a.bas}`);
}

/** Yazdırıp asılabilen çalışma programı. */
export async function programPdf(ogrenci: Pick<Ogrenci, "full_name">, plan: Plan, gorevler: Gorev[]): Promise<File> {
  const doc = await belge();
  const ilk = gorevler[0]?.task_date ?? plan.start_date, son = gorevler.at(-1)?.task_date ?? plan.end_date;
  const y = baslik(doc, ogrenci.full_name, plan.title, `${gunAyYaz(ilk)} - ${gunAyYaz(son)}`);
  autoTable(doc, {
    startY: y, margin: { left: KENAR, right: KENAR, top: 16, bottom: 16 }, theme: "grid", rowPageBreak: "avoid",
    styles: { font: "Noto", fontSize: 9, cellPadding: 2, textColor: [35, 50, 55], lineColor: [215, 224, 223] },
    head: [["", "Görev", "Süre ve soru", "Çözdüğüm"]], headStyles: { fillColor: ANA, textColor: 255, fontStyle: "bold" }, columnStyles: { 0: { cellWidth: 9 }, 2: { cellWidth: 48 }, 3: { cellWidth: 24 } },
    body: [...new Set(gorevler.map((g) => g.task_date))].flatMap((gun) => [
      [{ content: temiz(gunYaz(gun)), colSpan: 4, styles: { fontStyle: "bold" as const, fillColor: [230, 240, 238] as [number, number, number] } }],
      ...gorevler.filter((g) => g.task_date === gun).map((g) => ["", temiz(`${g.subject}: ${g.topic}${g.note ? `\nNot: ${g.note}` : ""}`.replace(/\n/g, " ")), temiz(gorevOzeti(g).replace(/ · /g, ", ")), g.solved ? String(g.solved) : ""]),
    ]),
    // İlk sütun işaretlenecek kutudur.
    didDrawCell: (h) => {
      if (h.section !== "body" || h.column.index !== 0 || h.cell.colSpan > 1) return;
      doc.setDrawColor(...ANA).setLineWidth(0.35).rect(h.cell.x + 2.6, h.cell.y + 1.9, 3.8, 3.8);
    },
  });
  return bitir(doc, `${ogrenci.full_name} - çalışma programı ${ilk}`);
}
