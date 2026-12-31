import { useState } from "react";
import { Button } from "./button";

/** Silmeden önce ikinci bir dokunuş ister. */
export function SilDugmesi({ sil, bekliyor, ad = "Sil" }: { sil: () => void; bekliyor: boolean; ad?: string }) {
  const [sor, setSor] = useState(false);
  if (!sor) return <Button variant="ghost" onClick={() => setSor(true)}>{ad}</Button>;
  return (
    <>
      <Button disabled={bekliyor} onClick={sil}>Evet, sil</Button>
      <Button variant="ghost" onClick={() => setSor(false)}>Vazgeç</Button>
    </>
  );
}
