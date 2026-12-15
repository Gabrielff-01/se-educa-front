/* Capa de uma obra da biblioteca de acesso livre.
   Se a obra tiver imagem (capa_url), mostra a imagem. Se não, desenha a capa com a cor, o autor e o título. */

export type CapaDados = { titulo: string; autor: string; cor: string; capa_url?: string };

export function CapaObra({ obra, pequena = false }: { obra: CapaDados; pequena?: boolean }) {
  if (obra.capa_url) {
    return <img src={obra.capa_url} alt={`Capa de ${obra.titulo}`} className="aspect-[2/3] w-full rounded-xl object-cover shadow-md" />;
  }
  return (
    <div
      role="img"
      aria-label={`Capa de ${obra.titulo}, de ${obra.autor}`}
      className="relative flex aspect-[2/3] w-full flex-col justify-between overflow-hidden rounded-xl text-white shadow-md"
      style={{ background: `linear-gradient(160deg, ${obra.cor} 0%, ${obra.cor} 55%, rgba(0,0,0,.35) 140%), ${obra.cor}`, padding: pequena ? 6 : 12 }}
    >
      {/* lombada e moldura, como um livro de verdade */}
      <span className="absolute inset-y-0 left-0 w-[6%] bg-black/20" />
      <span className="pointer-events-none absolute inset-[6%] rounded-md border border-white/25" />
      <p className={`relative z-10 pl-[8%] font-semibold uppercase tracking-wider text-white/80 ${pequena ? "text-[6px]" : "text-[9.5px]"}`}>{obra.autor}</p>
      <div className="relative z-10 pl-[8%] pr-[4%]">
        <span className={`mb-1.5 block h-[2px] bg-white/70 ${pequena ? "w-3" : "w-6"}`} />
        <p className={`font-serif font-bold leading-[1.12] ${pequena ? "text-[8px]" : "text-[15px]"}`} style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>{obra.titulo}</p>
      </div>
    </div>
  );
}
