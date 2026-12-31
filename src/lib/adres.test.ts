import { expect, test } from "vitest";
import { anaAdres } from "./adres";

test("eski adresler sayfayı koruyarak yeni adrese gider", () => {
  const l = { hostname: "koclukpaneli-v2.tayfuncam154.workers.dev", pathname: "/veli/a", search: "?x=1", hash: "#y" };
  expect(anaAdres(l)).toBe("https://koclukpaneli.app/veli/a?x=1#y");
  expect(anaAdres({ ...l, hostname: "koclukpaneli.app" })).toBeNull();
  expect(anaAdres({ ...l, hostname: "localhost" })).toBeNull();
});
