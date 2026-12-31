import { expect, test } from "vitest";
import { eposta, ozet, postalik } from "./ileti";

const b = (id: string, kind = "odev", body: string | null = "Matematik") => ({ id, kind, title: `Başlık ${id}`, body, link: "/ogrenci?sekme=odevler" });

test("tek bildirim olduğu gibi, çok bildirim özetlenerek gider", () => {
  expect(ozet([b("1")])).toEqual({ title: "Başlık 1", body: "Matematik", link: "/ogrenci?sekme=odevler" });
  const cok = ozet([b("1"), b("2"), b("3"), b("4"), { ...b("5"), link: "/" }]);
  expect(cok.title).toBe("5 yeni bildirimin var");
  expect(cok.body).toContain("ve 2 bildirim daha");
  expect(cok.link).toBe("/");
});
test("e-posta metni kaçışlıdır, bağlantı siteden dışarı çıkmaz", () => {
  const e = eposta([{ ...b("1"), title: "<b>x</b>", link: "https://evil.example" }], "https://site.example");
  expect(e.html).not.toContain("<b>x</b>");
  expect(e.html).toContain('href="https://site.example/"');
});
test("rozet ve gün haberleri e-postaya girmez", () => expect(postalik([b("1", "rozet"), b("2", "gun"), b("3")]).map((x) => x.id)).toEqual(["3"]));
