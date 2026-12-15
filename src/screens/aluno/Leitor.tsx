/* Leitor de uma obra de acesso livre.

   - Abre no capítulo e na posição em que a pessoa parou (GET /api/obras/ID/leitura/).
   - Carrega um capítulo por vez (GET /api/obras/ID/capitulos/N/).
   - Enquanto a pessoa lê, salva onde ela está (PUT /api/obras/ID/leitura/): logo depois de rolar,
     ao trocar de capítulo e ao sair da tela. */

import { useCallback, useEffect, useRef, useState } from "react";
import { TopBar } from "@/components/TopBar";
import { IconBack, IconCheck, IconChevron, IconX } from "@/components/icons";
import { useApi } from "@/hooks/useApi";
import { api } from "@/lib/api";
import { GREEN, INDIGO, INK, INK_SOFT } from "@/theme/colors";
import type { LeituraResumo, Obra } from "./BibliotecaVirtual";

type Detalhe = Obra & { capitulos: { ordem: number; titulo: string }[] };
type Capitulo = { ordem: number; titulo: string; paragrafos: string[]; total_capitulos: number };

const TAMANHOS = [16, 18, 20, 22];

export function Leitor({ obraId, back }: { obraId: number; back: () => void }) {
  const { dados: obra } = useApi<Detalhe>(`/api/obras/${obraId}/`);
  const [capitulo, setCapitulo] = useState<Capitulo | null>(null);
  const [numero, setNumero] = useState<number | null>(null);
  const [retomar, setRetomar] = useState(0); // posição (0 a 1) para rolar quando o capítulo aparecer
  const [aviso, setAviso] = useState<string | null>(null);
  const [sumario, setSumario] = useState(false);
  const [tamanho, setTamanho] = useState(() => Number(localStorage.getItem("leitor.tamanho")) || 18);
  const [leitura, setLeitura] = useState<LeituraResumo | null>(null);
  const [onde, setOnde] = useState({ capitulo: 1, posicao: 0 }); // só para a barra de progresso
  const rolagem = useRef<HTMLDivElement>(null);
  const atual = useRef({ capitulo: 1, posicao: 0 });
  const timer = useRef<number | undefined>(undefined);
  // Só salva depois de saber onde a pessoa tinha parado: sair antes disso não pode apagar o progresso.
  const pronto = useRef(false);

  const salvar = useCallback(() => {
    window.clearTimeout(timer.current);
    if (!pronto.current) return;
    api<LeituraResumo>(`/api/obras/${obraId}/leitura/`, { method: "PUT", body: atual.current })
      .then(setLeitura).catch(() => {}); // sem internet: tenta de novo no próximo salvamento
  }, [obraId]);

  // 1. Onde parei?
  useEffect(() => {
    api<LeituraResumo>(`/api/obras/${obraId}/leitura/`).then((l) => {
      setLeitura(l);
      setNumero(l.capitulo);
      setRetomar(l.posicao);
      if (l.atualizada_em && (l.capitulo > 1 || l.posicao > 0.02)) setAviso(`Continuando do capítulo ${l.capitulo}`);
    }).catch(() => setNumero(1));
  }, [obraId]);

  // 2. Carrega o capítulo
  useEffect(() => {
    if (numero === null) return;
    let cancelado = false;
    setCapitulo(null);
    api<Capitulo>(`/api/obras/${obraId}/capitulos/${numero}/`).then((c) => { if (!cancelado) setCapitulo(c); }).catch(() => {});
    return () => { cancelado = true; };
  }, [obraId, numero]);

  // 3. Quando o capítulo aparece, rola até onde parou
  useEffect(() => {
    if (!capitulo || !rolagem.current) return;
    const el = rolagem.current;
    requestAnimationFrame(() => { el.scrollTop = retomar * Math.max(0, el.scrollHeight - el.clientHeight); });
    atual.current = { capitulo: capitulo.ordem, posicao: retomar };
    setOnde(atual.current);
    pronto.current = true;
  }, [capitulo, retomar]);

  // 4. Salva ao sair da tela ou do app
  useEffect(() => {
    const aoEsconder = () => { if (document.visibilityState === "hidden") salvar(); };
    document.addEventListener("visibilitychange", aoEsconder);
    return () => { document.removeEventListener("visibilitychange", aoEsconder); salvar(); };
  }, [salvar]);

  useEffect(() => { if (!aviso) return; const t = window.setTimeout(() => setAviso(null), 3500); return () => window.clearTimeout(t); }, [aviso]);

  const aoRolar = () => {
    const el = rolagem.current;
    if (!el || !capitulo) return;
    const max = el.scrollHeight - el.clientHeight;
    atual.current = { capitulo: capitulo.ordem, posicao: max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 1 };
    setOnde(atual.current);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(salvar, 1500);
  };

  const irPara = (n: number) => {
    if (!obra || n < 1 || n > obra.total_capitulos) return;
    atual.current = { capitulo: n, posicao: 0 };
    setRetomar(0);
    setNumero(n);
    setSumario(false);
    salvar();
  };

  const mudarTamanho = () => {
    const proximo = TAMANHOS[(TAMANHOS.indexOf(tamanho) + 1) % TAMANHOS.length];
    setTamanho(proximo);
    localStorage.setItem("leitor.tamanho", String(proximo));
  };

  const total = obra?.total_capitulos ?? capitulo?.total_capitulos ?? 0;
  const percentual = total ? Math.round(100 * ((onde.capitulo - 1) + onde.posicao) / total) : 0;
  const ultimo = capitulo && capitulo.ordem === total;

  return (
    <>
      <TopBar title={obra?.titulo ?? "Carregando…"} subtitle={capitulo ? `Capítulo ${capitulo.ordem} de ${total}` : obra?.autor}
        onBack={() => { salvar(); back(); }} accent={INDIGO}
        right={
          <div className="flex gap-1.5">
            <button onClick={mudarTamanho} aria-label="Mudar o tamanho da letra" className="grid h-9 w-9 place-items-center rounded-full bg-white text-[13px] font-bold shadow-sm" style={{ color: INK }}>Aa</button>
            <button onClick={() => setSumario(true)} aria-label="Ver capítulos" className="grid h-9 place-items-center rounded-full bg-white px-3 text-[12px] font-bold shadow-sm" style={{ color: INK }}>Sumário</button>
          </div>
        } />

      {aviso && (
        <div className="mx-5 mb-2 rounded-2xl px-3.5 py-2 text-[12px] font-semibold" style={{ background: INDIGO + "14", color: INDIGO }}>{aviso}</div>
      )}

      <div ref={rolagem} onScroll={aoRolar} className="scroll-area flex-1 overflow-y-auto px-6 pb-8">
        {!capitulo && <p className="py-10 text-center text-[13px]" style={{ color: INK_SOFT }}>Abrindo o capítulo…</p>}
        {capitulo && (
          <article className="mx-auto max-w-[620px] rounded-3xl bg-[#fbf8f1] px-5 py-6 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: INK_SOFT }}>{obra?.autor}</p>
            <h2 className="mt-1 mb-5 text-[20px] font-bold leading-snug" style={{ color: INK, fontFamily: "Georgia, 'Times New Roman', serif" }}>{capitulo.titulo}</h2>
            {capitulo.paragrafos.map((p, i) => (
              <p key={i} className="mb-4 text-justify" style={{ fontSize: tamanho, lineHeight: 1.7, color: "#1d2733", fontFamily: "Georgia, 'Times New Roman', serif", hyphens: "auto" }} lang="pt-BR">{p}</p>
            ))}
            <div className="mt-6 flex gap-2.5">
              <button onClick={() => irPara(capitulo.ordem - 1)} disabled={capitulo.ordem <= 1}
                className="flex flex-1 items-center justify-center gap-1 rounded-2xl bg-white py-3 text-[13px] font-bold shadow-sm disabled:opacity-40" style={{ color: INK }}>
                <IconBack size={16} /> Anterior
              </button>
              {ultimo ? (
                <button onClick={() => { atual.current = { capitulo: capitulo.ordem, posicao: 1 }; salvar(); back(); }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3 text-[13px] font-bold text-white" style={{ background: GREEN }}>
                  <IconCheck size={16} /> Terminei
                </button>
              ) : (
                <button onClick={() => irPara(capitulo.ordem + 1)}
                  className="flex flex-1 items-center justify-center gap-1 rounded-2xl py-3 text-[13px] font-bold text-white" style={{ background: INDIGO }}>
                  Próximo <IconChevron size={16} />
                </button>
              )}
            </div>
          </article>
        )}
      </div>

      <div className="px-5 pb-3 pt-2">
        <div className="h-1.5 overflow-hidden rounded-full bg-black/10"><div className="h-full rounded-full" style={{ width: `${percentual}%`, background: INDIGO }} /></div>
        <p className="mt-1 text-center text-[11px]" style={{ color: INK_SOFT }}>
          {leitura?.concluida ? "Você já terminou esta obra · " : ""}{percentual}% da obra
        </p>
      </div>

      {sumario && obra && (
        <div className="absolute inset-0 z-30 flex flex-col bg-black/40" onClick={() => setSumario(false)}>
          <div className="mt-auto max-h-[75%] overflow-y-auto rounded-t-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[16px] font-bold" style={{ color: INK }}>Capítulos</h3>
              <button onClick={() => setSumario(false)} aria-label="Fechar" style={{ color: INK_SOFT }}><IconX size={20} /></button>
            </div>
            {obra.capitulos.map((c) => (
              <button key={c.ordem} onClick={() => irPara(c.ordem)}
                className="flex w-full items-center gap-3 border-b border-black/5 py-2.5 text-left text-[13px]"
                style={{ color: c.ordem === capitulo?.ordem ? INDIGO : INK, fontWeight: c.ordem === capitulo?.ordem ? 700 : 400 }}>
                <span className="w-8 flex-none text-[11px]" style={{ color: INK_SOFT }}>{c.ordem}</span>
                <span className="min-w-0 flex-1 truncate">{c.titulo}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
