/* Biblioteca Virtual do aluno.

   1. "Continuar lendo": a última obra que a pessoa abriu e ainda não terminou.
   2. Obras de acesso livre: clássicos em domínio público lidos aqui dentro do SE Educa
      (GET /api/obras/). Como o texto está no nosso sistema, salvamos onde a pessoa parou.
   3. MEC Livros: atalho para a biblioteca digital do MEC (fora do SE Educa, com a conta gov.br). */

import { CapaObra } from "@/components/CapaObra";
import { Screen } from "@/components/Screen";
import { SectionHeader } from "@/components/SectionHeader";
import { TopBar } from "@/components/TopBar";
import { IconBook, IconCheck, IconExternal, IconShield } from "@/components/icons";
import { useApi } from "@/hooks/useApi";
import { BLUE, BLUE_DARK, GREEN, INDIGO, INK, INK_SOFT } from "@/theme/colors";

export const MEC_LIVROS_URL = "https://meclivros.mec.gov.br/";

export type LeituraResumo = {
  capitulo: number; posicao: number; percentual: number; concluida: boolean; total_capitulos: number; atualizada_em: string | null;
};
export type Obra = {
  id: number; titulo: string; autor: string; ano: number | null; genero: string; sinopse: string; cor: string; capa_url: string;
  fonte: string; total_capitulos: number; disponivel: boolean; minha_leitura: LeituraResumo | null;
};

function Barra({ valor, cor = INDIGO }: { valor: number; cor?: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10">
      <div className="h-full rounded-full" style={{ width: `${Math.max(3, valor)}%`, background: cor }} />
    </div>
  );
}

export function BibliotecaVirtual({ back, abrirObra }: { back: () => void; abrirObra: (id: number) => void }) {
  const { dados: obras, carregando, erro, recarregar } = useApi<Obra[]>("/api/obras/");
  const emAndamento = (obras ?? [])
    .filter((o) => o.disponivel && o.minha_leitura && !o.minha_leitura.concluida)
    .sort((a, b) => (b.minha_leitura!.atualizada_em ?? "").localeCompare(a.minha_leitura!.atualizada_em ?? ""));
  const continuar = emAndamento[0];

  return (
    <>
      <TopBar title="Biblioteca Virtual" subtitle="Leia de graça, no seu ritmo" onBack={back} accent={INDIGO} />
      <Screen>
        {continuar && (
          <button onClick={() => abrirObra(continuar.id)} className="flex w-full gap-3.5 overflow-hidden rounded-3xl p-4 text-left text-white active:scale-[0.99] transition"
            style={{ background: `linear-gradient(145deg, ${INDIGO}, ${BLUE_DARK})` }}>
            <div className="w-[62px] flex-none"><CapaObra obra={continuar} pequena /></div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wide text-white/70">Continuar lendo</p>
              <p className="mt-0.5 truncate text-[16px] font-extrabold leading-tight">{continuar.titulo}</p>
              <p className="truncate text-[12px] text-white/80">{continuar.autor}</p>
              <div className="mt-2.5"><Barra valor={continuar.minha_leitura!.percentual} cor="#fff" /></div>
              <p className="mt-1.5 text-[11.5px] text-white/85">
                Capítulo {continuar.minha_leitura!.capitulo} de {continuar.total_capitulos} · {continuar.minha_leitura!.percentual}% lido
              </p>
            </div>
          </button>
        )}

        <SectionHeader title="Obras de acesso livre" />
        <p className="-mt-1.5 mb-3 text-[12px]" style={{ color: INK_SOFT }}>
          Clássicos da literatura brasileira em domínio público. Leia aqui mesmo: o SE Educa guarda onde você parou.
        </p>

        {carregando && !obras && <p className="py-6 text-center text-[13px]" style={{ color: INK_SOFT }}>Carregando a estante…</p>}
        {erro && (
          <div className="card p-4 text-center text-[13px]" style={{ color: INK_SOFT }}>
            Não foi possível carregar as obras. <button onClick={recarregar} className="font-semibold" style={{ color: BLUE }}>Tentar de novo</button>
          </div>
        )}
        {obras && obras.length === 0 && (
          <div className="card p-4 text-center text-[13px]" style={{ color: INK_SOFT }}>A estante ainda está vazia.</div>
        )}

        <div className="grid grid-cols-2 gap-x-3.5 gap-y-5">
          {(obras ?? []).map((obra) => {
            const leitura = obra.minha_leitura;
            return (
              <button key={obra.id} disabled={!obra.disponivel} onClick={() => abrirObra(obra.id)}
                className="text-left transition active:scale-[0.98] disabled:opacity-60">
                <CapaObra obra={obra} />
                <p className="mt-2 line-clamp-2 text-[13px] font-bold leading-snug" style={{ color: INK }}>{obra.titulo}</p>
                <p className="truncate text-[11.5px]" style={{ color: INK_SOFT }}>{obra.autor}{obra.ano ? ` · ${obra.ano}` : ""}</p>
                {!obra.disponivel && <p className="mt-1 text-[11px] font-semibold" style={{ color: INK_SOFT }}>Em breve</p>}
                {obra.disponivel && leitura && (leitura.concluida
                  ? <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold" style={{ color: GREEN }}><IconCheck size={13} /> Lido</p>
                  : <div className="mt-1.5"><Barra valor={leitura.percentual} /><p className="mt-1 text-[10.5px]" style={{ color: INK_SOFT }}>{leitura.percentual}% lido</p></div>)}
              </button>
            );
          })}
        </div>

        <SectionHeader title="Quer ler outras obras?" />
        <a href={MEC_LIVROS_URL} target="_blank" rel="noopener noreferrer"
          className="card flex items-center gap-3.5 p-4 active:scale-[0.99] transition">
          <div className="grid h-12 w-12 flex-none place-items-center rounded-2xl" style={{ background: INDIGO + "16", color: INDIGO }}><IconBook size={23} /></div>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold" style={{ color: INK }}>MEC Livros</p>
            <p className="text-[11.5px] leading-snug" style={{ color: INK_SOFT }}>Biblioteca digital gratuita do MEC, com milhares de títulos para pegar emprestado com a conta gov.br.</p>
          </div>
          <span style={{ color: INK_SOFT }}><IconExternal size={17} /></span>
        </a>
        <div className="mt-3 flex gap-2.5 rounded-2xl p-3.5 text-[11.5px]" style={{ background: BLUE + "0d", color: INK_SOFT }}>
          <span style={{ color: BLUE }}><IconShield size={17} /></span>O MEC Livros abre no site oficial do Governo Federal. O SE Educa não armazena seus dados de acesso ao gov.br.
        </div>
      </Screen>
    </>
  );
}
