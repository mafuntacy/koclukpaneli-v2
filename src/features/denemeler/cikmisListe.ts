/**
 * Soru kitapçığının tamamı ÖSYM sitesinde açık olan çıkmış İngilizce sınavları.
 * 2009 ve öncesindeki "YDS" üniversite giriş sınavıdır (100 soru), 2013'te başlayan YDS'den ayrıdır. Yılları çakışmaz.
 * ÖSYM 2022'den beri YDS ve YÖKDİL'in yalnızca %10'unu yayımlıyor: o PDF'ler eklenmez.
 */
export type CikmisSinav = {
  sinav: "yds" | "ydt" | "lys5" | "yokdil" | "kpds";
  yil: number;
  /** Sınavı ayıran sözcükler: "ilkbahar", "sonbahar", ay adı ya da sıra ("1"). */
  donem: string[];
  alan?: "fen" | "sosyal" | "saglik";
  ad: string;
  pdf: string;
  /** Cevaplar kitapçığın içinde değilse ÖSYM'nin ayrı yayımladığı anahtar. */
  anahtar?: string;
  /** Aynı yılda listede olmayan başka bir sınav daha var: dönem yazılmadan eşleşmez. */
  digerDonem?: boolean;
};

const O = "https://dokuman.osym.gov.tr/pdfdokuman/";

export const CIKMIS: CikmisSinav[] = [
  // 2000'de üç dil tek dosyadadır: bağlantı İngilizce sayfasını açar.
  { sinav: "yds", yil: 2000, donem: ["haziran"], ad: "2000 YDS (üniversite sınavı)", pdf: "https://dokuman.osym.gov.tr/web/eskidosyalar/1531.pdf#page=41", anahtar: "https://dokuman.osym.gov.tr/web/eskidosyalar/1531.pdf#page=65" },
  { sinav: "yds", yil: 2001, donem: ["haziran"], ad: "2001 YDS (üniversite sınavı)", pdf: "https://dokuman.osym.gov.tr/web/eskidosyalar/1392.PDF", anahtar: "https://dokuman.osym.gov.tr/web/eskidosyalar/1394.PDF#page=3" },
  { sinav: "yds", yil: 2002, donem: ["haziran"], ad: "2002 YDS (üniversite sınavı)", pdf: "https://dokuman.osym.gov.tr/web/eskidosyalar/1197.pdf", anahtar: "https://dokuman.osym.gov.tr/web/eskidosyalar/1201.pdf" },
  { sinav: "yds", yil: 2003, donem: ["haziran"], ad: "2003 YDS (üniversite sınavı)", pdf: "https://dokuman.osym.gov.tr/web/eskidosyalar/995.pdf", anahtar: "https://dokuman.osym.gov.tr/web/eskidosyalar/999.pdf" },
  { sinav: "yds", yil: 2004, donem: ["haziran"], ad: "2004 YDS (üniversite sınavı)", pdf: "https://dokuman.osym.gov.tr/web/eskidosyalar/820.pdf", anahtar: "https://dokuman.osym.gov.tr/web/eskidosyalar/824.pdf" },
  { sinav: "yds", yil: 2005, donem: ["haziran"], ad: "2005 YDS (üniversite sınavı)", pdf: "https://dokuman.osym.gov.tr/web/eskidosyalar/616.pdf", anahtar: "https://dokuman.osym.gov.tr/web/eskidosyalar/620.pdf" },
  { sinav: "yds", yil: 2006, donem: ["haziran"], ad: "2006 YDS (üniversite sınavı)", pdf: O + "arsiv/2006YDS/yds_ingilizce.pdf", anahtar: O + "arsiv/2006YDS/yds_ingilizce_cevap_anahtari.pdf" },
  { sinav: "yds", yil: 2007, donem: ["haziran"], ad: "2007 YDS (üniversite sınavı)", pdf: O + "arsiv/2007YDS/yds2007ingilizce.pdf", anahtar: O + "arsiv/2007YDS/yds2007ingilizcecevapanahtari.pdf" },
  { sinav: "yds", yil: 2008, donem: ["haziran"], ad: "2008 YDS (üniversite sınavı)", pdf: O + "arsiv/2008/2008YDS/yds2008ingilizce.pdf", anahtar: O + "arsiv/2008/2008YDS/yds2008ingilizcecevapanahtari.pdf" },
  { sinav: "yds", yil: 2009, donem: ["haziran"], ad: "2009 YDS (üniversite sınavı)", pdf: O + "arsiv/2009/2009YDS/yds2009ingilizce.pdf", anahtar: O + "arsiv/2009/2009YDS/yds2009ingilizcecevapanahtari.pdf" },
  { sinav: "yds", yil: 2013, donem: ["ilkbahar", "nisan"], ad: "2013 YDS İlkbahar", pdf: "https://dokuman.osym.gov.tr/web/eskidosyalar/2434.pdf" },
  { sinav: "yds", yil: 2013, donem: ["sonbahar", "eylul"], ad: "2013 YDS Sonbahar", pdf: O + "2013/YDS/SONBAHAR/2013_YDS_SONBAHAR_INGILIZCE.pdf" },
  { sinav: "yds", yil: 2014, donem: ["ilkbahar", "nisan"], ad: "2014 YDS İlkbahar", pdf: O + "2014/YDS/2014_YDS_ILKBAHAR_INGILIZCE.pdf" },
  { sinav: "yds", yil: 2014, donem: ["sonbahar", "eylul"], ad: "2014 YDS Sonbahar", pdf: O + "2014/YDS/sonbahar/2014_YDS_SONBAHAR_INGILIZCE.pdf" },
  { sinav: "yds", yil: 2015, donem: ["ilkbahar", "nisan"], ad: "2015 YDS İlkbahar", pdf: O + "2015/YDSILKBAHAR/2015_YDS_ILKBAHAR_INGILIZCE.pdf" },
  { sinav: "yds", yil: 2015, donem: ["sonbahar", "eylul"], ad: "2015 YDS Sonbahar", pdf: O + "2015/YDSSONBAHAR/2015_YDS_SONBAHAR_INGILIZCE.pdf" },
  { sinav: "yds", yil: 2016, donem: ["ilkbahar", "mart"], ad: "2016 YDS İlkbahar", pdf: O + "2016/YDSILKBAHAR/2016_YDS_ILKBAHAR_INGILIZCE.pdf" },
  { sinav: "yds", yil: 2016, donem: ["sonbahar", "eylul"], ad: "2016 YDS Sonbahar", pdf: O + "2016/YDSSONBAHAR/2016_YDS_Sonbahar_Ingilizce.pdf" },
  { sinav: "yds", yil: 2017, donem: ["ilkbahar", "nisan"], ad: "2017 YDS İlkbahar", pdf: O + "2017/YDSILKBAHAR/2017_YDS_Ilkbahar_Ingilizce.pdf" },
  { sinav: "yds", yil: 2017, donem: ["sonbahar", "eylul"], ad: "2017 YDS Sonbahar", pdf: O + "2017/YDSSONBAHAR/2017_YDS_Sonbahar_Ingilizce.pdf" },
  { sinav: "yds", yil: 2018, donem: ["ilkbahar", "nisan", "1"], ad: "2018 YDS İlkbahar", pdf: O + "2018/YDSILKBAHAR/CS/ING24072018.pdf" },
  { sinav: "yds", yil: 2018, donem: ["sonbahar", "eylul", "2"], ad: "2018 YDS Sonbahar", pdf: O + "2018/YDSSONBAHAR/CS/yds_sonbahar_ingilizce12112019.pdf" },
  { sinav: "yds", yil: 2018, donem: ["aralik", "3"], ad: "2018 YDS Aralık", pdf: O + "2018/YDS-3/yds3_ingilizce12112019.pdf" },
  { sinav: "yds", yil: 2019, donem: ["ilkbahar", "mart", "1"], ad: "2019 YDS İlkbahar", pdf: O + "2019/YDS-1/CS/YDS1_ingilizce.pdf" },
  { sinav: "yds", yil: 2019, donem: ["sonbahar", "eylul", "2"], ad: "2019 YDS Sonbahar", pdf: O + "2019/YDS-2/CS/YDS2_ingilizce.pdf" },
  { sinav: "yds", yil: 2019, donem: ["aralik", "3"], ad: "2019 YDS Aralık", pdf: O + "2019/YDS-3/CS/YDS3_kitapcik.pdf" },
  { sinav: "yds", yil: 2020, donem: ["sonbahar", "eylul", "1"], ad: "2020 YDS", pdf: O + "2020/YDS-1/CS/YDS1_ingilizce.pdf" },
  { sinav: "yds", yil: 2021, donem: ["ilkbahar", "nisan", "1"], ad: "2021 YDS İlkbahar", pdf: O + "2021/YDS-1/CS/YDS1_ingilizce.pdf" },
  { sinav: "yds", yil: 2021, donem: ["sonbahar", "ekim", "2"], ad: "2021 YDS Sonbahar", pdf: O + "2021/YDS-2/CS/YDS2_ingilizce.pdf" },
  { sinav: "ydt", yil: 2018, donem: ["temmuz"], ad: "2018 YDT", pdf: O + "2018/YKS/YDTING01072018.pdf" },
  { sinav: "ydt", yil: 2019, donem: ["haziran"], ad: "2019 YDT", pdf: O + "2019/YKS/TSK/ydt_ingilizce_yks_2019_web.pdf" },
  { sinav: "ydt", yil: 2020, donem: ["haziran"], ad: "2020 YDT", pdf: O + "2020/YKS/TSK/ydt_ingilizce_yks_2020.pdf" },
  { sinav: "ydt", yil: 2021, donem: ["haziran"], ad: "2021 YDT", pdf: O + "2021/YKS/TSK/ydt_ingilizce_yks_2021.pdf" },
  { sinav: "ydt", yil: 2022, donem: ["haziran"], ad: "2022 YDT", pdf: O + "2022/YKS/TSK/yks_2022_ydt_ingilizce.pdf" },
  { sinav: "ydt", yil: 2023, donem: ["haziran"], ad: "2023 YDT", pdf: O + "2023/YKS/TSK/yks_ydt_ing_2023_kitapcik_Sp72a.pdf" },
  { sinav: "ydt", yil: 2024, donem: ["haziran"], ad: "2024 YDT", pdf: O + "2024/YKS/TSK/yks_ydt_ing_2024_kitapcik_Sp865a.pdf" },
  { sinav: "ydt", yil: 2025, donem: ["haziran"], ad: "2025 YDT", pdf: O + "2025/YKS/TSK/yks_ydt_ing_2025_kitapcik_Si42.pdf" },
  { sinav: "ydt", yil: 2026, donem: ["haziran"], ad: "2026 YDT", pdf: "https://cdn.osym.gov.tr/pdfdokuman/2026/YKS/TSK/ydt_ing_2026_kitapcik_Di55.pdf" },
  { sinav: "lys5", yil: 2010, donem: ["haziran"], ad: "2010 LYS-5", pdf: "https://dokuman.osym.gov.tr/web/eskidosyalar/293.pdf", anahtar: "https://dokuman.osym.gov.tr/web/eskidosyalar/297.pdf" },
  { sinav: "lys5", yil: 2012, donem: ["haziran"], ad: "2012 LYS-5", pdf: "https://dokuman.osym.gov.tr/web/eskidosyalar/192.pdf" },
  { sinav: "lys5", yil: 2013, donem: ["haziran"], ad: "2013 LYS-5", pdf: "https://dokuman.osym.gov.tr/web/eskidosyalar/154.pdf" },
  { sinav: "lys5", yil: 2014, donem: ["haziran"], ad: "2014 LYS-5", pdf: O + "2014/LYS/sorucevap/2014LYS-5ingilizce22062014.pdf" },
  { sinav: "lys5", yil: 2015, donem: ["haziran"], ad: "2015 LYS-5", pdf: O + "2015/LYS/Sorular/LYS5_INGILIZCE30062015.pdf" },
  { sinav: "lys5", yil: 2016, donem: ["haziran"], ad: "2016 LYS-5", pdf: O + "2016/LYS/Sorular/LYS5_INGILIZCE26062016.pdf" },
  { sinav: "lys5", yil: 2017, donem: ["haziran"], ad: "2017 LYS-5", pdf: O + "2017/OSYS/LYS/LYS5INGILIZCE18062017.pdf" },
  { sinav: "yokdil", yil: 2019, donem: ["sonbahar", "kasim"], alan: "fen", ad: "2019 YÖKDİL Sonbahar Fen", pdf: O + "2019/YOKDIL/CS/YOKDIL_Ingilizce_fen.pdf", digerDonem: true },
  { sinav: "yokdil", yil: 2019, donem: ["sonbahar", "kasim"], alan: "sosyal", ad: "2019 YÖKDİL Sonbahar Sosyal", pdf: O + "2019/YOKDIL/CS/YOKDIL_Ingilizce_sosyalbilim.pdf", digerDonem: true },
  { sinav: "yokdil", yil: 2019, donem: ["sonbahar", "kasim"], alan: "saglik", ad: "2019 YÖKDİL Sonbahar Sağlık", pdf: O + "2019/YOKDIL/CS/YOKDIL_Ingilizce_saglikbilim.pdf", digerDonem: true },
  { sinav: "yokdil", yil: 2020, donem: ["ilkbahar", "mart", "1"], alan: "fen", ad: "2020 YÖKDİL İlkbahar Fen", pdf: O + "2020/YOKDIL-1/CS/YOKDIL1_Ingilizce_fen.pdf" },
  { sinav: "yokdil", yil: 2020, donem: ["ilkbahar", "mart", "1"], alan: "sosyal", ad: "2020 YÖKDİL İlkbahar Sosyal", pdf: O + "2020/YOKDIL-1/CS/YOKDIL1_Ingilizce_sosyalbilim.pdf" },
  { sinav: "yokdil", yil: 2020, donem: ["ilkbahar", "mart", "1"], alan: "saglik", ad: "2020 YÖKDİL İlkbahar Sağlık", pdf: O + "2020/YOKDIL-1/CS/YOKDIL1_Ingilizce_saglikbilim.pdf" },
  { sinav: "yokdil", yil: 2020, donem: ["sonbahar", "subat", "2"], alan: "fen", ad: "2020 YÖKDİL Sonbahar Fen", pdf: O + "2020/YOKDIL-2/CS/YOKDIL2_Ingilizce_fen.pdf" },
  { sinav: "yokdil", yil: 2020, donem: ["sonbahar", "subat", "2"], alan: "sosyal", ad: "2020 YÖKDİL Sonbahar Sosyal", pdf: O + "2020/YOKDIL-2/CS/YOKDIL2_Ingilizce_sosyalbilim.pdf" },
  { sinav: "yokdil", yil: 2020, donem: ["sonbahar", "subat", "2"], alan: "saglik", ad: "2020 YÖKDİL Sonbahar Sağlık", pdf: O + "2020/YOKDIL-2/CS/YOKDIL2_Ingilizce_saglikbilim.pdf" },
  { sinav: "yokdil", yil: 2021, donem: ["ilkbahar", "mart", "1"], alan: "fen", ad: "2021 YÖKDİL İlkbahar Fen", pdf: O + "2021/YOKDILDONEM1/CS/YOKDIL1_Ingilizce_fen.pdf" },
  { sinav: "yokdil", yil: 2021, donem: ["ilkbahar", "mart", "1"], alan: "sosyal", ad: "2021 YÖKDİL İlkbahar Sosyal", pdf: O + "2021/YOKDILDONEM1/CS/YOKDIL1_Ingilizce_sosyalbilim.pdf" },
  { sinav: "yokdil", yil: 2021, donem: ["ilkbahar", "mart", "1"], alan: "saglik", ad: "2021 YÖKDİL İlkbahar Sağlık", pdf: O + "2021/YOKDILDONEM1/CS/YOKDIL1_Ingilizce_saglikbilim.pdf" },
  { sinav: "yokdil", yil: 2021, donem: ["sonbahar", "agustos", "2"], alan: "fen", ad: "2021 YÖKDİL Sonbahar Fen", pdf: O + "2021/YOKDIL-2/CS/YOKDIL2_Ingilizce_fen.pdf" },
  { sinav: "yokdil", yil: 2021, donem: ["sonbahar", "agustos", "2"], alan: "sosyal", ad: "2021 YÖKDİL Sonbahar Sosyal", pdf: O + "2021/YOKDIL-2/CS/YOKDIL2_Ingilizce_sosyalbilim.pdf" },
  { sinav: "yokdil", yil: 2021, donem: ["sonbahar", "agustos", "2"], alan: "saglik", ad: "2021 YÖKDİL Sonbahar Sağlık", pdf: O + "2021/YOKDIL-2/CS/YOKDIL2_Ingilizce_saglikbilim.pdf" },
  { sinav: "kpds", yil: 2006, donem: ["ilkbahar", "mayis"], ad: "2006 KPDS İlkbahar", pdf: O + "arsiv/2006KPDSMAYIS/INGILIZCE/kpds2006mayisingilizce.pdf", anahtar: O + "arsiv/2006KPDSMAYIS/INGILIZCE/kpds2006mayisingilizcecevapanahtari.pdf" },
  { sinav: "kpds", yil: 2006, donem: ["sonbahar", "kasim"], ad: "2006 KPDS Sonbahar", pdf: O + "arsiv/2006KPDSKASIM/INGILIZCE/kpds2006kasimingilizce.pdf", anahtar: O + "arsiv/2006KPDSKASIM/INGILIZCE/kpds2006kasimingilizcecevapanahtari.pdf" },
  { sinav: "kpds", yil: 2007, donem: ["ilkbahar", "mayis"], ad: "2007 KPDS İlkbahar", pdf: O + "arsiv/2007KPDSMAYIS/INGILIZCE/kpds2007mayisingilizce.pdf", anahtar: O + "arsiv/2007KPDSMAYIS/INGILIZCE/kpds2007mayisingilizcecevapanahtari.pdf" },
  { sinav: "kpds", yil: 2007, donem: ["sonbahar", "kasim"], ad: "2007 KPDS Sonbahar", pdf: O + "arsiv/2007KPDSKASIM/INGILIZCE/kpds2007kasimingilizce.pdf", anahtar: O + "arsiv/2007KPDSKASIM/INGILIZCE/kpds2007kasimingilizcecevapanahtari.pdf" },
  { sinav: "kpds", yil: 2008, donem: ["ilkbahar", "mayis"], ad: "2008 KPDS İlkbahar", pdf: O + "arsiv/2008/KPDS2008MAYIS/INGILIZCE/kpds2008mayisingilizce.pdf", anahtar: O + "arsiv/2008/KPDS2008MAYIS/INGILIZCE/kpds2008mayisingilizcecevapanahtari.pdf" },
  { sinav: "kpds", yil: 2008, donem: ["sonbahar", "kasim"], ad: "2008 KPDS Sonbahar", pdf: O + "arsiv/2008/2008KPDSKASIM/INGILIZCE/kpds2008kasimingilizce.pdf", anahtar: O + "arsiv/2008/2008KPDSKASIM/INGILIZCE/kpds2008kasimingilizcecevapanahtari.pdf" },
  { sinav: "kpds", yil: 2012, donem: ["ilkbahar", "mayis"], ad: "2012 KPDS İlkbahar", pdf: "https://dokuman.osym.gov.tr/web/eskidosyalar/2298.pdf" },
  { sinav: "kpds", yil: 2012, donem: ["sonbahar", "kasim"], ad: "2012 KPDS Sonbahar", pdf: "https://dokuman.osym.gov.tr/web/eskidosyalar/2318.pdf" },
];
