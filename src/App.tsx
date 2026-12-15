/* App: guarda o estado (tela atual, perfil, acessibilidade) e escolhe qual tela mostrar.
   Cada tela fica em src/screens; aqui só tem a "casca" e a navegação. */

import { useEffect, useRef, useState } from "react";
import { BottomNav } from "@/components/BottomNav";
import { NaoLidasContext } from "@/components/Painel";
import { TEMA_PERFIL } from "@/theme/colors";
import { HOME_BY_PERFIL, PERFIL_BY_SCREEN, TELAS_PUBLICAS, screenFromHash } from "@/routes";
import type { ScreenId } from "@/routes";
import { Inscricao } from "@/screens/acesso/Inscricao";
import { Login } from "@/screens/acesso/Login";
import type { Chegada } from "@/screens/acesso/Login";
import { AlunoHome } from "@/screens/aluno/AlunoHome";
import { BibliotecaVirtual } from "@/screens/aluno/BibliotecaVirtual";
import { Leitor } from "@/screens/aluno/Leitor";
import { Boletim } from "@/screens/aluno/Boletim";
import { Frequencia } from "@/screens/aluno/Frequencia";
import { HistoricoEscolar } from "@/screens/aluno/HistoricoEscolar";
import { Horarios } from "@/screens/aluno/Horarios";
import { MapaEstudos } from "@/screens/aluno/MapaEstudos";
import { Merenda } from "@/screens/aluno/Merenda";
import { Notas } from "@/screens/aluno/Notas";
import { Olimpiadas } from "@/screens/aluno/Olimpiadas";
import { Transporte } from "@/screens/aluno/Transporte";
import { Calendario } from "@/screens/comum/Calendario";
import { Chat } from "@/screens/comum/Chat";
import { Comunicados } from "@/screens/comum/Comunicados";
import { Configuracoes } from "@/screens/comum/Configuracoes";
import { HistoricoAlteracoes } from "@/screens/comum/HistoricoAlteracoes";
import { MeuPerfil } from "@/screens/comum/MeuPerfil";
import { Notificacoes } from "@/screens/comum/Notificacoes";
import { Pedidos } from "@/screens/comum/Pedidos";
import { Tarefas } from "@/screens/comum/Tarefas";
import { AdmAlunos } from "@/screens/escola/AdmAlunos";
import { AdmBoletins } from "@/screens/escola/AdmBoletins";
import { AdmDiario } from "@/screens/escola/AdmDiario";
import { AdmHorarios } from "@/screens/escola/AdmHorarios";
import { AdmMatriculas } from "@/screens/escola/AdmMatriculas";
import { AdmProfessores } from "@/screens/escola/AdmProfessores";
import { AdmTurmas } from "@/screens/escola/AdmTurmas";
import { DocumentosRecebidos } from "@/screens/escola/DocumentosRecebidos";
import { EscolaHome } from "@/screens/escola/EscolaHome";
import { GestorFreqSocial } from "@/screens/escola/GestorFreqSocial";
import { GestorPendencias } from "@/screens/escola/GestorPendencias";
import { ProfDiario } from "@/screens/professor/ProfDiario";
import { ProfFrequencia } from "@/screens/professor/ProfFrequencia";
import { ProfNotas } from "@/screens/professor/ProfNotas";
import { ProfPlanejamento } from "@/screens/professor/ProfPlanejamento";
import { ProfessorHome } from "@/screens/professor/ProfessorHome";
import { ResponsavelHome } from "@/screens/responsavel/ResponsavelHome";
import { NotificacoesSecretaria } from "@/screens/secretaria/NotificacoesSecretaria";
import { SecCargaHoraria } from "@/screens/secretaria/SecCargaHoraria";
import { SecEnturmacao } from "@/screens/secretaria/SecEnturmacao";
import { SecMatriculas } from "@/screens/secretaria/SecMatriculas";
import { SecPedagogico } from "@/screens/secretaria/SecPedagogico";
import { SecPesquisas } from "@/screens/secretaria/SecPesquisas";
import { SecRegional } from "@/screens/secretaria/SecRegional";
import { SecretariaHome } from "@/screens/secretaria/SecretariaHome";
import { DedMatrizes } from "@/screens/setores/DedMatrizes";
import { DedOfertas } from "@/screens/setores/DedOfertas";
import { DiesCalendario } from "@/screens/setores/DiesCalendario";
import { DiesAtos } from "@/screens/setores/DiesAtos";
import { DiesCursos } from "@/screens/setores/DiesCursos";
import { DiesEscolas } from "@/screens/setores/DiesEscolas";
import { EscInscricoes } from "@/screens/escola/EscInscricoes";
import { EscOlimpiadas } from "@/screens/escola/EscOlimpiadas";
import { EscRotas } from "@/screens/escola/EscRotas";
import { DiesMunicipios } from "@/screens/setores/DiesMunicipios";
import { DiesTurmas } from "@/screens/setores/DiesTurmas";
import { RhLotacoes } from "@/screens/setores/RhLotacoes";
import { RhAfastamentos } from "@/screens/setores/RhAfastamentos";
import { RhCarencias } from "@/screens/setores/RhCarencias";
import { RhPainel } from "@/screens/setores/RhPainel";
import { RhProfessores } from "@/screens/setores/RhProfessores";
import { Acompanhamento } from "@/screens/servicos/Acompanhamento";
import { EnviarDocumentos } from "@/screens/servicos/EnviarDocumentos";
import { Escolas } from "@/screens/servicos/Escolas";
import { FichaEscola } from "@/screens/comum/FichaEscola";
import { Matricula } from "@/screens/servicos/Matricula";
import { SecretariaVirtual } from "@/screens/servicos/SecretariaVirtual";
import { useApi } from "@/hooks/useApi";
import { UsuarioContext } from "@/hooks/useUsuario";
import { EVENTO_SAIU, logout, sessaoAtual, verificarSessao } from "@/lib/api";
import type { Notificacao, Usuario } from "@/lib/tipos";
import type { A11y, EscCtx, Perfil } from "@/types";

/* PORTEIRO: decide qual tela pode aparecer agora.
   - Sem login: só o login e a matrícula pela internet. Qualquer outro endereço vira login.
   - Com login: o login e a matrícula voltam pro Início do perfil.
   - Tela de outro perfil (ex.: aluno abrindo "#/rhProfessores"): volta pro Início do perfil.
   Assim, copiar o endereço e abrir em outro navegador cai no login. */
function telaPermitida(tela: ScreenId, usuario: Usuario | null): ScreenId {
  if (!usuario) return TELAS_PUBLICAS.includes(tela) ? tela : "login";
  const inicio = HOME_BY_PERFIL[usuario.perfil];
  if (TELAS_PUBLICAS.includes(tela)) return inicio;
  const dono = PERFIL_BY_SCREEN[tela];
  return dono && dono !== usuario.perfil ? inicio : tela;
}

export default function App() {
  // Quem está logado (vem do login na API; o crachá fica guardado só neste navegador).
  const [usuario, setUsuario] = useState<Usuario | null>(() => sessaoAtual()?.usuario ?? null);
  // A tela pedida (pelo endereço ou por um clique). A que aparece de verdade passa pelo porteiro.
  const [pedida, setScreen] = useState<ScreenId>(() => screenFromHash() ?? "login");
  const screen = telaPermitida(pedida, usuario);
  const usuarioRef = useRef(usuario);
  usuarioRef.current = usuario;
  const perfil: Perfil = usuario?.perfil ?? "aluno";
  const [a11y, setA11y] = useState<A11y>({ fontScale: 1, contraste: false, animacoes: true });
  // Ida e volta entre o login e a matrícula: o CPF novo vai pra matrícula; o CPF com cadastro volta pro login.
  const [cpfDaMatricula, setCpfDaMatricula] = useState<string | undefined>();
  const [chegada, setChegada] = useState<Chegada | null>(null);
  const irPraMatricula = (cpf?: string) => { setCpfDaMatricula(cpf); setScreen("inscricao"); };
  const irProLogin = (c?: Chegada) => { setChegada(c ?? null); setScreen("login"); };

  const goHome = () => setScreen(HOME_BY_PERFIL[perfil]);

  const showChrome = !TELAS_PUBLICAS.includes(screen);
  const showNav = showChrome && screen !== "chat" && screen !== "leitor";

  const [escCtx, setEscCtx] = useState<EscCtx>("todas");
  const [fichaDe, setFichaDe] = useState<number | null>(null); // escola escolhida na tela Escolas da DIES
  const abrirFicha = (id: number) => { setFichaDe(id); setScreen("fichaEscola"); };
  // Obra aberta no leitor da Biblioteca (guardada na aba, para o "recarregar" voltar ao mesmo livro).
  const [obraAberta, setObraAberta] = useState<number | null>(() => Number(sessionStorage.getItem("obraAberta")) || null);
  const abrirObra = (id: number) => { setObraAberta(id); sessionStorage.setItem("obraAberta", String(id)); setScreen("leitor"); };
  const nav = (s: ScreenId) => { if (s === "escolas") setEscCtx("todas"); setScreen(s); };

  /* Rotas: cada tela ganha um endereço próprio (#/notas, #/perfil...).
     Assim o botão "voltar" do navegador funciona e dá pra mandar o link de uma tela. */
  const prevScreen = useRef<ScreenId | null>(null);
  useEffect(() => {
    const alvo = `#/${screen}`;
    if (window.location.hash !== alvo) {
      // Ao abrir o site (ou quando o porteiro trocou a tela), substitui o endereço em vez de
      // empilhar: assim o "voltar" do navegador não leva pra uma tela que não podia abrir.
      if (prevScreen.current === null || pedida !== screen) window.history.replaceState(null, "", alvo);
      else window.history.pushState(null, "", alvo);
    }
    if (pedida !== screen) setScreen(screen);
    prevScreen.current = screen;
  }, [screen, pedida]);
  useEffect(() => {
    const onVoltar = () => { const s = screenFromHash(); if (s) setScreen(s); };
    window.addEventListener("popstate", onVoltar);
    return () => window.removeEventListener("popstate", onVoltar);
  }, []);

  const entrar = (u: Usuario) => { setUsuario(u); setScreen(HOME_BY_PERFIL[u.perfil]); };
  // Sai e esquece o que estava aberto (a próxima pessoa no mesmo computador começa do zero).
  const encerrar = () => { setUsuario(null); setFichaDe(null); setChegada(null); setCpfDaMatricula(undefined); setScreen("login"); };
  const sair = () => { logout(); encerrar(); };

  // Ao abrir o site com um crachá guardado: a API confirma se ele ainda vale (pode ter vencido
  // ou sido cancelado no botão Sair de outra aba). Se não vale, volta pro login.
  useEffect(() => {
    if (!sessaoAtual()) return;
    verificarSessao().then((u) => (u ? setUsuario(u) : encerrar()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // A sessão acabou no meio do uso (crachá venceu) ou a pessoa saiu/entrou em OUTRA aba.
  useEffect(() => {
    const acabou = () => encerrar();
    const outraAba = (e: StorageEvent) => {
      if (e.key !== null && e.key !== "se-educa-sessao") return;
      const sessao = sessaoAtual();
      if (!sessao) encerrar(); // saiu na outra aba: sai aqui também
      else if (sessao.usuario.id !== usuarioRef.current?.id) { setUsuario(sessao.usuario); setScreen(HOME_BY_PERFIL[sessao.usuario.perfil]); } // entrou outra pessoa
      // (se for só o crachá renovado na outra aba, não muda nada aqui)
    };
    window.addEventListener(EVENTO_SAIU, acabou);
    window.addEventListener("storage", outraAba);
    return () => { window.removeEventListener(EVENTO_SAIU, acabou); window.removeEventListener("storage", outraAba); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Número no sino: quantas notificações novas. Busca de novo a cada troca de tela
  // (assim, depois de abrir as notificações, o número some).
  const notificacoes = useApi<Notificacao[]>(usuario ? "/api/notificacoes/" : null);
  const recarregarNotificacoes = notificacoes.recarregar;
  useEffect(() => { recarregarNotificacoes(); }, [screen, recarregarNotificacoes]);
  const naoLidas = (notificacoes.dados ?? []).filter((n) => n.nova).length;

  const voltar = () => (window.history.length > 1 ? window.history.back() : goHome());

  const renderScreen = () => {
    switch (screen) {
      case "login": return <Login key={chegada?.usuario ?? "vazio"} chegada={chegada} onEnter={entrar} onMatricula={irPraMatricula} />;
      case "inscricao": return <Inscricao key={cpfDaMatricula ?? "novo"} cpfInicial={cpfDaMatricula} voltar={() => irProLogin()} irProLogin={irProLogin} />;
      case "alunoHome": return <AlunoHome nav={nav} />;
      case "responsavelHome": return <ResponsavelHome nav={nav} />;
      case "notas": return <Notas back={goHome} />;
      case "frequencia": return <Frequencia back={goHome} />;
      case "horarios": return <Horarios back={goHome} />;
      case "boletim": return <Boletim back={goHome} />;
      case "historico": return <HistoricoEscolar back={goHome} />;
      case "tarefas": return <Tarefas back={goHome} role={perfil === "professor" ? "professor" : "aluno"} />;
      case "comunicados": return <Comunicados back={goHome} />;
      case "matricula": return <Matricula back={() => setScreen("secretariaVirtual")} />;
      case "escolas": return <Escolas key={"l" + escCtx} back={goHome} perfil={perfil} ctx={escCtx} />;
      case "acompanhamento": return <Acompanhamento back={() => setScreen("secretariaVirtual")} />;
      case "secretariaVirtual": return <SecretariaVirtual back={goHome} nav={nav} />;
      case "notificacoes": return perfil === "secretaria" ? <NotificacoesSecretaria back={goHome} nav={nav} /> : <Notificacoes back={goHome} nav={nav} />;
      case "perfil": return <MeuPerfil back={goHome} onLogout={sair} perfil={perfil} nav={nav} usuario={usuario} />;
      case "configuracoes": return <Configuracoes back={goHome} a11y={a11y} setA11y={setA11y} onLogout={sair} />;
      case "professorHome": return <ProfessorHome nav={nav} />;
      case "profNotas": return <ProfNotas back={goHome} />;
      case "profFrequencia": return <ProfFrequencia back={goHome} />;
      case "profDiario": return <ProfDiario back={goHome} />;
      case "profPlanejamento": return <ProfPlanejamento back={goHome} />;
      case "escolaHome": return <EscolaHome nav={nav} />;
      case "secretariaHome": return <SecretariaHome nav={nav} usuario={usuario} abrirEscolas={(c) => { setEscCtx(c); setScreen("escolas"); }} />;
      case "admMatriculas": return <AdmMatriculas back={goHome} />;
      case "admTurmas": return <AdmTurmas back={goHome} nav={nav} />;
      case "admProfessores": return <AdmProfessores back={goHome} nav={nav} />;
      case "admHorarios": return <AdmHorarios back={goHome} />;
      case "admDiario": return <AdmDiario back={goHome} />;
      case "admBoletins": return <AdmBoletins back={goHome} />;
      case "secMatriculas": return <SecMatriculas back={goHome} />;
      case "secEnturmacao": return <SecEnturmacao back={goHome} />;
      case "secPedagogico": return <SecPedagogico back={goHome} />;
      case "secCargaHoraria": return <SecCargaHoraria back={goHome} />;
      case "secRegional": return <SecRegional back={goHome} />;
      case "mapaEstudos": return <MapaEstudos back={goHome} />;
      case "transporte": return <Transporte back={goHome} />;
      case "olimpiadas": return <Olimpiadas back={goHome} />;
      case "escOlimpiadas": return <EscOlimpiadas back={goHome} />;
      case "escRotas": return <EscRotas back={goHome} />;
      case "merenda": return <Merenda back={goHome} />;
      case "mapaEscolas": return <Escolas key="mapa" back={goHome} perfil={perfil} modoInicial="mapa" />;
      case "secPesquisas": return <SecPesquisas back={goHome} />;
      case "biblioteca": return <BibliotecaVirtual back={goHome} abrirObra={abrirObra} />;
      case "leitor": return obraAberta ? <Leitor key={obraAberta} obraId={obraAberta} back={() => setScreen("biblioteca")} /> : <BibliotecaVirtual back={goHome} abrirObra={abrirObra} />;
      case "gestorFreqSocial": return <GestorFreqSocial back={goHome} />;
      case "gestorPendencias": return <GestorPendencias back={goHome} />;
      case "calendario": return <Calendario back={goHome} />;
      case "chat": return <Chat back={goHome} />;
      case "diesEscolas": return <DiesEscolas back={goHome} abrirFicha={abrirFicha} />;
      case "fichaEscola": return <FichaEscola back={voltar} inicial={fichaDe} />;
      case "diesTurmas": return <DiesTurmas back={goHome} />;
      case "diesCursos": return <DiesCursos back={goHome} />;
      case "diesCalendario": return <DiesCalendario back={goHome} />;
      case "diesAtos": return <DiesAtos back={goHome} />;
      case "diesMunicipios": return <DiesMunicipios back={goHome} />;
      case "dedOfertas": return <DedOfertas back={goHome} />;
      case "dedMatrizes": return <DedMatrizes back={goHome} />;
      case "rhProfessores": return <RhProfessores back={goHome} />;
      case "rhLotacoes": return <RhLotacoes back={goHome} />;
      case "rhPainel": return <RhPainel back={goHome} nav={nav} />;
      case "rhCarencias": return <RhCarencias back={goHome} />;
      case "rhAfastamentos": return <RhAfastamentos back={goHome} />;
      case "admAlunos": return <AdmAlunos back={goHome} />;
      case "historicoAlteracoes": return <HistoricoAlteracoes back={goHome} />;
      case "escPedidos": return <Pedidos back={goHome} lado="escola" />;
      case "diesPedidos": return <Pedidos back={goHome} lado="dies" />;
      case "documentos": return <EnviarDocumentos back={goHome} />;
      case "escDocumentos": return <DocumentosRecebidos back={goHome} />;
      case "escInscricoes": return <EscInscricoes back={goHome} nav={nav} />;
    }
  };

  // Largura máxima do conteúdo: o login fica estreito (formulário),
  // o resto usa uma coluna confortável de ler no desktop. A matrícula pela internet
  // (fundo cinza próprio e coluna centralizada, igual à página HTML) ocupa tudo.
  // As telas de Início no visual novo (painel com coluna do calendário) usam a tela larga.
  // Cor do perfil (aluno azul, responsável índigo, professor azul-petróleo, escola verde, secretaria laranja).
  // Vira variáveis CSS que o menu, os botões e os cartões do Início usam.
  const tema = TEMA_PERFIL[perfil] ?? TEMA_PERFIL.aluno;
  const varsDoTema = { "--perfil": tema.cor, "--perfil-escura": tema.escura, "--perfil-luz": tema.luz, "--perfil-clara": tema.clara } as React.CSSProperties;
  const TELAS_LARGAS: ScreenId[] = ["alunoHome", "responsavelHome", "professorHome", "escolaHome", "secretariaHome"];
  const largura = screen === "inscricao" ? "" : screen === "login" ? "max-w-md" : TELAS_LARGAS.includes(screen) ? "max-w-[1360px]" : "max-w-3xl";

  return (
    <UsuarioContext.Provider value={usuario}>
    <NaoLidasContext.Provider value={naoLidas}>
    <div className={`flex h-full w-full flex-col bg-[color:var(--color-surface)] md:flex-row ${a11y.animacoes ? "" : "no-anim"}`} style={{ filter: a11y.contraste ? "contrast(1.14) saturate(1.05)" : undefined, ...varsDoTema }}>
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className={`mx-auto flex min-h-0 w-full flex-1 flex-col ${largura}`} style={{ zoom: a11y.fontScale } as React.CSSProperties}>{renderScreen()}</div>
      </main>
      {showNav && <BottomNav perfil={perfil} usuario={usuario} screen={screen} nav={nav} badge={naoLidas} onSair={sair} />}
    </div>
    </NaoLidasContext.Provider>
    </UsuarioContext.Provider>
  );
}
