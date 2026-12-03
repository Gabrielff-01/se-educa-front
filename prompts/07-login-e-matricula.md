# 07. Login e matrícula pela internet

**Ferramenta:** Claude · **Onde virou código:** apps `contas` (senhas.py, views.py), `inscricoes`, telas de acesso, `escInscricoes` e `App.tsx` (porteiro de telas)

## Prompt atual (v3)

```
CONTEXTO
SE Educa. O login usa CPF/usuário/e-mail e senha. Antes do login havia uma tela
"Fazer matrícula / Já tenho cadastro" e um atalho "Ver todas as telas do protótipo".

PEDIDO
- O primeiro passo do login é o CPF (ou usuário/e-mail). O sistema diz se a pessoa já tem
  cadastro; se não tiver, leva para a matrícula pela internet.
- Na matrícula, a ordem é: série → turno → município → escola (só escolas com turma
  daquela série e turno).
- Quem aprova a matrícula é a ESCOLA escolhida, que já escolhe a turma.
- Tirar da tela de login os botões com senhas prontas.
- O site abre direto no login (sem a tela de escolha antes) e sem "Ver todas as telas".
- Camada de segurança nas senhas usando o hashlib.
- Copiar o endereço depois do login e abrir em outro navegador NÃO pode levar o acesso:
  tem que pedir login de novo.

REGRAS E RESTRIÇÕES
- CPF válido e único; NIS obrigatório para Bolsa Família.
- Limitar tentativas por IP (identificar, enviar inscrição e login).
- Senha guardada só como hash (PBKDF2-HMAC-SHA256 com hashlib, sal por senha),
  compatível com as senhas que já estão no banco.
- Nada de senha, token ou id no endereço. Sem login, só abrem o login e a matrícula;
  tela de outro perfil volta pro Início do perfil.
- Token de acesso curto; Sair cancela o de renovação na API.

FORMATO DA RESPOSTA
Arquivos completos, migrations, testes e teste no navegador em celular e computador.
```

## Histórico de versões

| Versão | Data | Mudança | Motivo |
|---|---|---|---|
| v1 | 2026-10-16 | Login real por usuário, sem a tela "escolha seu perfil". | Pedido do mentor. |
| v2 | 2026-11-11 | CPF primeiro, matrícula série→turno→escola, escola aprova, sem senhas prontas na tela. | Lista de ajustes do mentor de 2026-11-10. |
| v3 | 2026-12-03 | Abre direto no login, sem "todas as telas"; hash das senhas com hashlib; porteiro de telas; token de 30 min e Sair cancela na API. | Feedback do mentor de 2026-12-03. |
