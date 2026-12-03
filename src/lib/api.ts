/* Conversa com a API Django (se-educa-api).

   - API_URL: endereço da API. No seu PC é o runserver; na Vercel vem da variável VITE_API_URL.
   - login(): manda usuário e senha e guarda o "crachá" (token JWT) no navegador.
   - logout(): cancela o crachá na API (botão Sair) e apaga tudo que ficou guardado.
   - verificarSessao(): ao abrir o site, pergunta pra API se o crachá guardado ainda vale.
   - api(): faz qualquer pedido já mostrando o crachá. Se ele venceu, tenta renovar uma vez.
   - apiPublica(): pedido SEM login (ex.: a matrícula pela internet, feita antes de ter conta).
   - baixar(): busca um arquivo (ex.: o PDF de um documento) e devolve ele pronto pra mostrar na tela. */

import type { Usuario } from "@/lib/tipos";

export const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

const CHAVE = "se-educa-sessao";

/* SEGURANÇA DO LOGIN (pedido do mentor)
   - A senha só viaja no corpo do POST de login, por HTTPS. Ela NUNCA vai pro endereço
     (a barra lá em cima só tem o nome da tela, ex.: #/notas) e NUNCA fica guardada no navegador.
   - O que fica guardado é o crachá (token JWT), no localStorage. O localStorage é de cada
     navegador: copiar o endereço e abrir em outro navegador (ou no PC de outra pessoa)
     NÃO leva o crachá junto, e o App manda pro login.
   - O crachá de acesso vale 30 minutos; o de renovação, 8 horas. No botão Sair, a API
     cancela o de renovação, então nem uma cópia dele funciona mais. */
const OUTRAS_CHAVES = ["se-educa-aluno-escolhido"]; // apagadas também ao sair

/* Aviso pro App: "a sessão acabou" (venceu ou foi cancelada). Ele volta pro login. */
export const EVENTO_SAIU = "se-educa:saiu";
export type Sessao = { access: string; refresh: string; usuario: Usuario };

/* Erro que a API devolveu, já com a mensagem pronta pra mostrar na tela.
   - message: a primeira mensagem (serve pra mostrar num aviso só)
   - geral: erros que não são de um campo (ex.: "A matriz soma 733 horas...")
   - campos: o erro de cada campo do formulário: { letra: "Use 1 ou 2 letras..." }
   - dados: a resposta inteira, do jeito que veio (ex.: o erro de cada aluno ao lançar notas) */
export class ErroApi extends Error {
  status: number;
  geral: string;
  campos: Record<string, string>;
  dados: unknown;
  constructor(mensagem: string, status: number, campos: Record<string, string> = {}, geral = mensagem, dados: unknown = null) {
    super(mensagem);
    this.status = status;
    this.campos = campos;
    this.geral = geral;
    this.dados = dados;
  }
}

export function sessaoAtual(): Sessao | null {
  try {
    const salvo = localStorage.getItem(CHAVE);
    return salvo ? (JSON.parse(salvo) as Sessao) : null;
  } catch {
    return null; // modo anônimo ou dado estragado: trata como deslogado
  }
}

function salvarSessao(sessao: Sessao | null) {
  try {
    if (sessao) localStorage.setItem(CHAVE, JSON.stringify(sessao));
    else localStorage.removeItem(CHAVE);
  } catch {
    /* sem localStorage: a sessão só dura até recarregar a página */
  }
}

/* Junta mensagens que vêm em listas ou dentro de objetos (ex.: erro de um item da matriz). */
function textoDe(valor: unknown): string {
  if (Array.isArray(valor)) return valor.map(textoDe).filter(Boolean).join(" ");
  if (valor && typeof valor === "object") return Object.values(valor).map(textoDe).filter(Boolean).join(" ");
  return valor == null ? "" : String(valor);
}

/* Transforma a resposta de erro do Django REST Framework numa mensagem só.
   Ex.: { serie: ["Essa escola não oferece..."] } -> "Essa escola não oferece..." */
function lerErro(dados: unknown, status: number): ErroApi {
  if (status === 0) return new ErroApi("Não consegui falar com o servidor. Ele está ligado?", 0);
  if (!dados || typeof dados !== "object") return new ErroApi(`Erro ${status} no servidor.`, status);
  const campos: Record<string, string> = {};
  const mensagens: string[] = [];
  for (const [campo, valor] of Object.entries(dados as Record<string, unknown>)) {
    const texto = textoDe(valor);
    if (campo === "detail" || campo === "non_field_errors") mensagens.push(texto);
    else campos[campo] = texto;
  }
  const primeira = mensagens[0] ?? Object.values(campos)[0] ?? `Erro ${status} no servidor.`;
  return new ErroApi(primeira, status, campos, mensagens.join(" "), dados);
}

async function pedir(caminho: string, opcoes: RequestInit, token?: string) {
  // Com arquivo (FormData) o navegador monta o cabeçalho sozinho; o resto vai em JSON.
  const headers: Record<string, string> = opcoes.body instanceof FormData ? {} : { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    return await fetch(`${API_URL}${caminho}`, { ...opcoes, headers });
  } catch {
    throw new ErroApi("Não consegui falar com o servidor. Ele está ligado?", 0);
  }
}

export async function login(username: string, password: string): Promise<Sessao> {
  const resposta = await pedir("/api/auth/login/", { method: "POST", body: JSON.stringify({ username, password }) });
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) throw lerErro(dados, resposta.status);
  salvarSessao(dados as Sessao);
  return dados as Sessao;
}

/* Apaga tudo o que o SE Educa guardou neste navegador. */
function limparTudo() {
  salvarSessao(null);
  try { OUTRAS_CHAVES.forEach((chave) => localStorage.removeItem(chave)); } catch { /* sem localStorage */ }
}

/* Botão Sair: pede pra API cancelar o crachá de renovação e limpa o navegador.
   Não espera a resposta: mesmo sem internet, a pessoa sai na hora. */
export function logout() {
  const sessao = sessaoAtual();
  if (sessao) pedir("/api/auth/sair/", { method: "POST", body: JSON.stringify({ refresh: sessao.refresh }) }).catch(() => {});
  limparTudo();
}

/* A sessão acabou sem a pessoa clicar em Sair (crachá vencido ou cancelado). */
function sessaoAcabou() {
  limparTudo();
  window.dispatchEvent(new Event(EVENTO_SAIU));
}

/* Pede um novo crachá de acesso usando o de renovação (vale 8 horas). */
async function renovar(sessao: Sessao): Promise<Sessao | null> {
  const resposta = await pedir("/api/auth/refresh/", { method: "POST", body: JSON.stringify({ refresh: sessao.refresh }) });
  if (!resposta.ok) return null;
  const { access } = await resposta.json();
  const nova = { ...sessao, access };
  salvarSessao(nova);
  return nova;
}

/* Uma tela pede várias coisas ao mesmo tempo. Se o crachá venceu, todas recebem 401 juntas;
   assim só UMA renovação vai pra API e as outras esperam por ela. */
let renovando: Promise<Sessao | null> | null = null;
function renovarUmaVez(sessao: Sessao) {
  if (!renovando) renovando = renovar(sessao).finally(() => { renovando = null; });
  return renovando;
}

/* Faz o pedido com o crachá; se ele venceu (401), renova uma vez e tenta de novo. */
async function pedirLogado(caminho: string, opcoes: RequestInit) {
  let sessao = sessaoAtual();
  if (!sessao) throw new ErroApi("Faça login para ver estes dados.", 401);
  let resposta = await pedir(caminho, opcoes, sessao.access);
  if (resposta.status === 401) {
    sessao = await renovarUmaVez(sessao);
    if (!sessao) {
      sessaoAcabou();
      throw new ErroApi("Sua sessão expirou. Entre de novo.", 401);
    }
    resposta = await pedir(caminho, opcoes, sessao.access);
  }
  return resposta;
}

/* Ao abrir o site: o crachá guardado ainda vale? Devolve o usuário atualizado,
   ou null se a sessão acabou (aí o App mostra o login). Se o servidor estiver fora do ar,
   confia no que está guardado (os pedidos seguintes conferem de novo). */
export async function verificarSessao(): Promise<Usuario | null> {
  const sessao = sessaoAtual();
  if (!sessao) return null;
  try {
    const usuario = await api<Usuario>("/api/auth/eu/");
    const atual = sessaoAtual();
    if (atual) salvarSessao({ ...atual, usuario });
    return usuario;
  } catch (e) {
    if (e instanceof ErroApi && e.status === 401) { limparTudo(); return null; }
    return sessao.usuario;
  }
}

/* Pedido genérico. Ex.: api<Escola[]>("/api/escolas/")
   ou api("/api/turmas/", { method: "POST", body: { escola: 1, ... } })
   Pra mandar arquivo, o body é um FormData (ele vai do jeito que está, sem virar JSON). */
export async function api<T>(caminho: string, { method = "GET", body }: { method?: string; body?: unknown } = {}): Promise<T> {
  const corpo = body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body);
  const resposta = await pedirLogado(caminho, { method, body: corpo });

  if (resposta.status === 204) return undefined as T; // DELETE não devolve nada
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) throw lerErro(dados, resposta.status);
  return dados as T;
}

/* Pedido sem crachá, para as telas de quem ainda não tem login (matrícula pela internet). */
export async function apiPublica<T>(caminho: string, { method = "GET", body }: { method?: string; body?: unknown } = {}): Promise<T> {
  const resposta = await pedir(caminho, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) throw lerErro(dados, resposta.status);
  return dados as T;
}

/* Busca um arquivo protegido (precisa do crachá) e devolve um endereço temporário do navegador
   ("blob:..."), que dá pra usar num <img>, num <iframe> ou num link de baixar. */
export async function baixar(caminho: string): Promise<string> {
  const resposta = await pedirLogado(caminho, { method: "GET" });
  if (!resposta.ok) throw lerErro(await resposta.json().catch(() => null), resposta.status);
  return URL.createObjectURL(await resposta.blob());
}
