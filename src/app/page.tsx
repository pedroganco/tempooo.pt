import { Arranque } from "@/components/Arranque";
import { MARCACAO } from "@/motor/marcacao";

export default function Inicio() {
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: MARCACAO }} />
      <Arranque />
    </>
  );
}
