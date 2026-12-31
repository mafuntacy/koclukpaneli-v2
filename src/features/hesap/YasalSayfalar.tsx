import type { ReactNode } from "react";
import { Link } from "react-router";
import { Card } from "@/components/ui/card";

const ILETISIM = "tayfuncam22@gmail.com";

const Sayfa = ({ children }: { children: ReactNode }) => (
  <main className="mx-auto grid max-w-2xl gap-4 p-4 py-8 text-sm leading-relaxed">
    <Link to="/giris" className="text-primary underline">Koçluk Paneli giriş sayfası</Link>
    {children}
    <Card title="İletişim">
      <p>Sorular, bilgi düzeltme ve silme istekleri için: <a className="text-primary underline" href={`mailto:${ILETISIM}`}>{ILETISIM}</a></p>
    </Card>
    <p className="text-muted-foreground">Son güncelleme: 31 Aralık 2026</p>
  </main>
);

export const GizlilikSayfasi = () => (
  <Sayfa>
    <h1 className="text-2xl font-bold">Gizlilik Politikası</h1>
    <p>Koçluk Paneli, koçların öğrencilerinin konu, deneme, program ve ödev takibini yaptığı bir sitedir.</p>
    <Card title="Hangi bilgileri tutuyoruz?">
      <ul className="grid list-disc gap-1 pl-5">
        <li>Hesap bilgileri: ad, e-posta adresi ve parolanın geri çevrilemeyen özeti.</li>
        <li>Eğitim bilgileri: sınıf, hazırlanılan sınav, hedefler, konu durumu, deneme sonuçları, program ve ödevler.</li>
        <li>Kullanım bilgileri: siteye girilen günler, eklenen kelimeler, kazanılan rozetler, YKS başvuru işareti ve bildirimler.</li>
        <li>Koçun eklediği PDF dosyaları.</li>
        <li>Telefon bildirimini açtıysan cihazının bildirim adresi. Bildirimi kapatınca ya da çıkış yapınca silinir.</li>
        <li>Koç eklediyse iletişim bilgileri: öğrenci telefonu, veli adı ve telefonu.</li>
      </ul>
    </Card>
    <Card title="Google ile giriş">
      <p>Google ile girersen Google'dan adını, e-posta adresini, profil fotoğrafı bağlantını ve hesap kimliğini alırız. Bunları yalnızca hesabını tanımak ve giriş yapmanı sağlamak için kullanırız. Gmail, Drive ya da takvim gibi başka Google verilerine erişmeyiz.</p>
    </Card>
    <Card title="Bilgileri kim görür?">
      <p>Öğrencinin bilgilerini öğrencinin kendisi, koçu ve site yöneticisi görür. Sınıf liginde, aynı koçun aynı sınıf ve alandaki öğrencileri birbirinin adını ve lig puanını görür. Koç bir veli bağlantısı oluşturursa, bağlantıya sahip kişi öğrencinin özetini görebilir. Bilgileri satmayız ve reklam için kullanmayız.</p>
    </Card>
    <Card title="Nerede saklanır?">
      <p>Veriler ve dosyalar, hizmet sağlayıcımız Supabase'in Avrupa Birliği'ndeki (İrlanda) sunucularında tutulur. Site Cloudflare üzerinden yayınlanır. Tarayıcında yalnızca oturumunu açık tutan bilgi, odak sayacının süresi ve puan hesaplamada yazdığın diploma notu saklanır.</p>
    </Card>
    <Card title="Bildirimler">
      <p>Telefon bildirimleri, kullandığın tarayıcının bildirim hizmeti (Google, Apple, Mozilla ya da Microsoft) üzerinden şifreli gider. E-posta bildirimleri hesabındaki adrese Gmail üzerinden gönderilir. İkisini de zil menüsündeki ayarlardan kapatabilirsin.</p>
    </Card>
    <Card title="Sözlük kaynağı">
      <p>Kelime çevirileri siteyle birlikte gelen sözlükten yapılır, yazdığın kelimeler başka bir hizmete gönderilmez. Sözlük verisi CC BY-SA 4.0 lisanslıdır, ayrıntısı <a className="text-primary underline" href="/sozluk/KAYNAK.txt">kaynak sayfasındadır</a>.</p>
    </Card>
    <Card title="Hakların">
      <p>Bilgilerinin bir kopyasını, düzeltilmesini ya da silinmesini isteyebilirsin. 18 yaşından küçük öğrenciler için veliler de istekte bulunabilir.</p>
    </Card>
  </Sayfa>
);

export const KosullarSayfasi = () => (
  <Sayfa>
    <h1 className="text-2xl font-bold">Kullanım Koşulları</h1>
    <Card title="Hizmet"><p>Koçluk Paneli, koç ile öğrencinin çalışma takibini kolaylaştırır. Sınav başarısı ya da belirli bir sonuç garanti etmez.</p></Card>
    <Card title="Hesabın"><p>Doğru bilgi vermen ve parolanı kimseyle paylaşmaman gerekir. 18 yaşından küçük öğrenciler siteyi velisinin bilgisi ve izniyle kullanır.</p></Card>
    <Card title="Uygun kullanım"><p>Başkasının hesabına girmeye çalışmak, izinsiz bilgi paylaşmak ya da siteyi bozacak işlemler yapmak yasaktır. Bu durumda hesap kapatılabilir.</p></Card>
    <Card title="Değişiklikler"><p>Site ve bu koşullar zamanla değişebilir. Güncel metin her zaman bu sayfadadır. Kişisel bilgiler için <Link className="text-primary underline" to="/gizlilik">Gizlilik Politikası</Link> geçerlidir.</p></Card>
  </Sayfa>
);
