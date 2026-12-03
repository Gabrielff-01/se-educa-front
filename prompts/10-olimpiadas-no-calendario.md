# 10. Olimpíadas no calendário

**Ferramenta:** Claude · **Onde virou código:** rota `/api/agenda/` (`academico/paineis.py`) e tela `calendario`

## Prompt atual (v1)

```
CONTEXTO
SE Educa, apps olimpiadas e academico (agenda). A escola já cadastra olimpíadas e o aluno se inscreve,
mas o calendário só mostrava uma lista fixa de olimpíadas nacionais.

PEDIDO
O dia da prova de cada olimpíada que a escola cadastra deve aparecer no calendário escolar,
junto com provas e tarefas, com cor e filtro próprios.

REGRAS E RESTRIÇÕES
- Aluno e responsável só veem as olimpíadas abertas à série do aluno.
- Se o aluno já está inscrito, o evento avisa.
- Escola e professor veem todas as olimpíadas da escola.
- Não mudar o que não foi pedido.

FORMATO DA RESPOSTA
Arquivos completos e teste automático da regra nova.
```

## Histórico de versões

| Versão | Data | Mudança | Motivo |
|---|---|---|---|
| v1 | 2026-12-03 | Prova das olimpíadas da escola no calendário (tipo "olimpiada", cor rosa, filtro). | Diferencial mostrado no vídeo pitch. |
