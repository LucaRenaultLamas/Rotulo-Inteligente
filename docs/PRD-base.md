# RotuloInteligente — PRD base

> Documento de partida para o `/plan-prd` do ECC no Claude Code.
> **O design do Figma é a fonte da verdade** (seção 9). Este PRD foi alinhado às telas do arquivo.
> Itens marcados com **[validar]** são hipóteses ou pontos que precisam de confirmação (jurídica, regulatória ou técnica) antes de virar requisito.

---

## 1. Problema

- Pacientes esquecem horários das doses e perdem a bula.
- Rótulos de medicamentos manipulados têm pouco espaço para informação.
- Farmácias não têm um canal simples para orientar o paciente e acompanhar a adesão depois que o produto sai do balcão.

## 2. Solução

Uma tag NFC colada no frasco guarda apenas um link com um código único e permanente (ex.: `rotulo.app/t/8F3KQ2X9LM7T`). Ao encostar o celular, o paciente vê como tomar, os cuidados e a bula, e o app cria os lembretes conforme a posologia. O mesmo código vem impresso no rótulo (formato `8F3K-Q2X9-LM7T`) e pode virar QR code, para quem não usa NFC. Os dados ficam no servidor e podem ser atualizados sem regravar a tag.

## 3. Modelo de negócio

- **SaaS B2B:** farmácias (foco inicial em manipulação) e, depois, indústria pagam pelo painel e gravam/colam as tags.
- **App gratuito** para o paciente (iOS e Android), mais um **portal web** do paciente.

## 4. Usuários e papéis

| Papel | Onde atua | O que faz |
|---|---|---|
| Farmacêutico / atendente | Painel web da farmácia | Cadastra medicamentos, pacientes e receitas; coleta consentimento LGPD; gera, grava e ativa tags; acompanha pendências e adesão |
| Administrador da farmácia | Painel web (Configurações) | Dados da farmácia (CNPJ, tipo), usuários e assinatura **[validar: telas ainda não desenhadas]** |
| Paciente | App mobile, portal web e página pública da tag | Lê a tag, vê como tomar, confirma lembretes, registra doses, vê histórico, gera PDF para o médico |
| Cuidador (opcional) | Recebe avisos | É avisado se uma dose for esquecida (**"em breve"** no design) |
| Administrador da plataforma | Painel interno | Suporte, auditoria, gestão de farmácias **[fora do Figma]** |

## 5. Fluxos principais

### 5.1 Farmácia — do cadastro à tag ativa
1. **Medicamento:** nome, princípio ativo, concentração, forma, registro Anvisa (ou "Manipulado"), posologia padrão (dose, frequência, duração) e resumo da bula. Status "Publicado".
2. **Paciente:** nome, data de nascimento, celular/WhatsApp; e-mail e CPF opcionais (coletar o mínimo); cuidador opcional (nome e celular).
3. **Consentimento LGPD** antes de vincular qualquer receita, com dois itens: tratar dados de saúde para posologia e lembretes; compartilhar avisos com o cuidador. Coleta por **link no WhatsApp** ou **termo impresso assinado no balcão**. Registra data, hora, versão do termo e quem coletou. Status: Aguardando → Consentiu.
4. **Receita** (feita pela farmácia): paciente, prescritor (nome e CRM), data e validade, foto da receita, medicamento, posologia do paciente (dose, frequência, dia e horário, duração, instruções). O painel avisa quando a posologia difere da padrão e mostra um resumo dos lembretes.
5. **Vincular tag:** gerar nova tag (código + URL) ou usar uma tag já gravada.
6. **Gravar tag** com iPhone + NFC Tools, guiado pelo painel: QR para copiar o link → gravar registro URL → **bloquear a tag (irreversível)** → testar a leitura → "Confirmar gravação". Opção de imprimir etiqueta.
7. **Ciclo de vida da tag:** Gerada → Gravada → Ativa (após a primeira leitura), com "última leitura" registrada.
8. Tag sem receita usa a posologia padrão do medicamento.

### 5.2 Paciente — primeira vez
1. Recebe da farmácia um link pelo WhatsApp (consentimento e acesso).
2. No app: tela de boas-vindas com consentimento LGPD explícito e link para o termo completo → "Aceitar e começar".
3. Encosta o celular no frasco (folha "Pronto para ler" no iOS) ou usa a câmera no QR code.
4. Vê a ficha do medicamento → "Criar lembretes" → confirma dia, horário, dose e duração, com a origem da posologia (receita ou padrão) → "Confirmar lembretes".

### 5.3 Paciente — dia a dia
1. Notificação na hora da dose → tela de alerta com "Tomei", "Adiar 15 min" e "Pular dose". Dica: encostar no frasco para confirmar que é o remédio certo.
2. Tela "Hoje" com as doses do dia, o progresso e os registros.
3. "Meus remédios" com origem da posologia, próxima dose e término.
4. "Histórico" com a adesão (%), doses atrasadas e esquecidas, filtros e "Compartilhar com o médico (PDF)".
5. Ficha do remédio com contato do farmacêutico e botão de WhatsApp; ajustar horário; parar lembretes.

### 5.4 Paciente sem app
- Ao encostar o celular, abre a **página pública do rótulo** (`rotulo.app/t/<código>`): farmácia verificada, nome, como tomar (**posologia padrão**), cuidados, link para a bula, lote e validade, e convite para baixar o app.
- **A posologia da receita não aparece na página pública**: só no app/portal, com login.

### 5.5 Portal web do paciente
- Login **sem senha, por código SMS** de 6 dígitos no celular. Primeiro acesso pelo link da farmácia no WhatsApp.
- Abas: Hoje, Meus remédios, Histórico; ficha do remédio; adicionar remédio pelo código impresso.
- Os alarmes tocam só no app do celular; no portal, o paciente vê e registra as doses.

### 5.6 Posologia — regra de prioridade
1. Se há receita vinculada → usa a **posologia da receita** (etiqueta "Da receita" / "Posologia da sua receita").
2. Senão → usa a **posologia padrão** do medicamento (etiqueta "Posologia padrão").
3. Qualquer mudança recalcula os lembretes futuros e avisa o paciente.

## 6. Requisitos funcionais (MVP)

**Painel web da farmácia (Next.js + Supabase)** — Figma, página "Web · Farmácia"
- RF01 — Login da farmácia (e-mail e senha) para farmácias e indústria. *(Web 01)*
- RF02 — Início com indicadores (tags ativas, receitas ativas, % de pacientes com app, adesão média), pendências e atalhos. *(Web 02)*
- RF03 — Cadastro e edição de medicamentos com posologia padrão estruturada e resumo da bula. *(Web 03)*
- RF04 — Cadastro de paciente com cuidador opcional e coleta de consentimento LGPD (WhatsApp ou termo impresso), com registro auditável. *(Web 04)*
- RF05 — Cadastro de receita com prescritor, validade, foto, posologia do paciente e vínculo com tag. Bloquear se não houver consentimento. *(Web 05)*
- RF06 — Gestão de tags: gerar códigos únicos não adivinháveis, guia de gravação, confirmar gravação, status e última leitura, imprimir etiqueta. *(Web 06)*
- RF07 — Pendências automáticas: tag não gravada, receita vencendo, consentimento pendente, tag sem receita. *(Web 02)*
- RF08 — Desativar um código (ex.: recall), exibindo aviso ao paciente. **[validar: não está no Figma]**

**Página pública e portal do paciente (Next.js)** — Figma, página "Web · Paciente"
- RF09 — Página pública da tag, mobile-first, sem login, só com a posologia padrão. *(Web Paciente 01)*
- RF10 — Login por código SMS. *(Web Paciente 02)*
- RF11 — Hoje, Meus remédios, Ficha do remédio e Histórico com PDF para o médico. *(Web Paciente 03–06)*
- RF12 — Adicionar remédio pelo código impresso. *(Web Paciente 04)*

**App mobile (React Native + Expo)** — Figma, página "Mobile · Paciente"
- RF13 — Boas-vindas com consentimento LGPD. *(App 01)*
- RF14 — Leitura da tag por NFC e por QR code; abertura por deep link (Universal Links / App Links). *(App 02)*
- RF15 — Ficha do medicamento com a origem da posologia. *(App 03)*
- RF16 — Confirmar lembretes; alarme alto mesmo no modo silencioso **[validar: limites do iOS]**; aviso ao cuidador (em breve). *(App 04)*
- RF17 — Hoje, com doses do dia e progresso, e barra de abas (Hoje, Remédios, Ler tag, Histórico). *(App 05)*
- RF18 — Alerta de dose: Tomei, Adiar 15 min, Pular dose. *(App 06)*
- RF19 — Histórico com adesão, filtros e PDF para o médico. *(App 07)*
- RF20 — Meus remédios e adicionar remédio. *(App 08)*

## 7. Requisitos não funcionais

- **Segurança e LGPD:** dados de saúde criptografados; Row Level Security no Supabase em todas as tabelas (cada farmácia só vê seus dados; cada paciente só vê os seus); registro de consentimento (data, hora, versão do termo, quem coletou); trilha de auditoria de acesso a receitas; direito de exclusão e portabilidade; coletar o mínimo de dados.
- **Hospedagem no Brasil** — o design promete "Dados hospedados no Brasil". Usar região São Paulo no Supabase.
- **Privacidade da tag:** a URL não contém dado pessoal; a página pública não mostra nada do paciente.
- **Acessibilidade:** público idoso, com letra grande, alto contraste, botões grandes e leitor de tela.
- **Desempenho:** página pública rápida em 4G.
- **Idioma:** português do Brasil.

## 8. Regulatório **[validar]**

- Lei 14.338/2022 (bula digital) e normas da Anvisa sobre bula, rotulagem e manipulados: o que pode constar no "resumo da bula" e na "bula completa", e quem responde pelo conteúdo.
- LGPD: base legal para dados de saúde, termo de consentimento (versões), encarregado (DPO), relatório de impacto (RIPD), consentimento do cuidador.
- Validade jurídica do aceite por link de WhatsApp e do termo impresso.
- Se lembretes e alertas configuram orientação farmacêutica.

## 9. Design (Figma) — fonte da verdade

**Arquivo:** https://www.figma.com/design/QVuQn13uu9Q8iFwQ1T6apE/RotuloInteligente-%E2%80%93-Modelos-de-telas

Regras:
- Toda tela parte do frame correspondente no Figma. Divergência entre o código e o Figma é bug.
- Extrair os tokens de design (cores, tipografia, espaçamentos, raios) para um pacote compartilhado entre web e mobile.
- Componentes recorrentes no design, para criar uma vez e reutilizar: Botão (primário, secundário, grande), Campo/Input, Cartão, Etiqueta (Da receita, Posologia padrão, status), Chave liga/desliga, Caixa de seleção, Barra de abas, Navegação superior, Logo, Tabela, Barra de progresso.
- Para implementar uma tela, usar o node-id do frame abaixo com o Figma MCP (`get_design_context`).

| Plataforma | Tela | node-id |
|---|---|---|
| Web · Farmácia | Web 01 · Login | `2:2` |
| | Web 02 · Início | `2:37` |
| | Web 03 · Medicamentos | `3:2` |
| | Web 04 · Paciente e consentimento | `3:165` |
| | Web 05 · Nova receita | `4:2` |
| | Web 06 · Tags NFC | `4:105` |
| Web · Paciente | 01 · Página pública do rótulo (celular, sem app) | `4:346` |
| | 02 · Entrar | `13:2` |
| | 03 · Hoje | `13:39` |
| | 04 · Meus remédios | `13:109` |
| | 05 · Ficha do remédio | `14:2` |
| | 06 · Histórico | `14:60` |
| Mobile · Paciente | App 01 · Boas-vindas e consentimento | `5:2` |
| | App 02 · Aproxime o celular (leitura da tag) | `5:40` |
| | App 03 · Ficha do medicamento | `5:63` |
| | App 04 · Confirmar lembretes | `5:94` |
| | App 05 · Hoje (doses do dia) | `6:2` |
| | App 06 · Alerta de dose | `6:72` |
| | App 07 · Histórico de doses | `6:94` |
| | App 08 · Meus remédios | `6:203` |

**Telas que aparecem no menu mas ainda não estão desenhadas:** listas de Pacientes e de Receitas, Configurações, bula completa, ajustar horário e o próprio PDF para o médico.

## 10. Hardware e testes

- Tags NTAG215/216.
- Gravação e teste com iPhone 15 via NFC Tools (sem gravador dedicado), seguindo o passo a passo da tela Web 06.
- O bloqueio da tag é **irreversível**: testar em tags de teste antes de bloquear.
- Testar a leitura em segundo plano no iPhone e no Android, e o fallback por QR code.

## 11. Fora do escopo do MVP

- Integração com sistemas de gestão de farmácia (ERP).
- Painel específico para a indústria.
- Aviso ao cuidador (marcado como "em breve").
- Leitura automática da foto da receita (OCR).
- Pagamentos dentro do app.

## 12. Métricas de sucesso

- Tags ativas e receitas ativas por farmácia (indicadores do Início).
- % de pacientes com app.
- Adesão às doses (% tomadas na hora; atrasadas; esquecidas).
- Tempo para cadastrar uma receita e ativar a tag.

## 13. Perguntas em aberto

1. O SMS de login e o link do WhatsApp usam qual provedor? Quem paga o envio?
2. A farmácia vê a adesão individual de cada paciente? Com qual consentimento?
3. Como fica o fluxo de um paciente que encontra a tag sem ter sido cadastrado pela farmácia (posologia padrão, conta própria)?
4. Como o painel cobra: por farmácia, por tag ou por volume?
5. O domínio definitivo é `rotulo.app`?
6. Quem desenha as telas que faltam (Pacientes, Receitas, Configurações, bula completa, PDF)?

---

# Roteiro de comandos ECC para o início do desenvolvimento

> Rodar no Claude Code, dentro de `E:\Projeto\RotuloInteligente`. Cada etapa termina com sua revisão antes de seguir.

### Etapa 0 — Diagnóstico e base
| Ordem | Comando | Para quê |
|---|---|---|
| 0.1 | `/project-init` | Ver o plano de configuração do ECC para o projeto (só diagnóstico, não aplica nada) |
| 0.2 | `/setup-pm` | Definir o gerenciador de pacotes (sugestão: pnpm, por causa do monorepo) |
| 0.3 | `/security-scan` | Conferir permissões, hooks e segredos antes de começar |
| 0.4 | `/hookify` | Criar hooks que bloqueiam leitura/edição de `.env` e commit de segredos |
| 0.5 | `/mcp` | Conectar o Figma MCP no Claude Code (e o Supabase MCP, se quiser) |

### Etapa 1 — Requisitos
| Ordem | Comando | Para quê |
|---|---|---|
| 1.1 | `/plan-prd` | Gerar o PRD final a partir deste documento (`docs/PRD-base.md`) |
| 1.2 | `/prp-prd` | (Opcional) Fechar as perguntas em aberto com questionário interativo |

### Etapa 2 — Arquitetura e design system
| Ordem | Comando | Para quê |
|---|---|---|
| 2.1 | `/plan` | Planejar o monorepo (painel web, portal/página pública, app mobile, pacote de UI/tokens, pacote de tipos), o esquema do banco e as políticas RLS |
| 2.2 | Figma MCP | Extrair tokens e componentes base do arquivo do Figma para o pacote de UI compartilhado |
| 2.3 | `/orch-build-mvp` | Montar a estrutura inicial a partir do PRD, com TDD, revisão e commit aprovado |
| 2.4 | `/checkpoint` | Marcar o ponto "estrutura pronta" |

### Etapa 3 — Funcionalidades (uma por vez, sempre com o frame do Figma)
| Ordem | Comando | Para quê |
|---|---|---|
| 3.0 | — | No pedido, cite o node-id do frame (tabela da seção 9) |
| 3.1 | `/orch-add-feature` | Ordem sugerida: banco + RLS → RF01 login → RF03 medicamentos → RF04 paciente/consentimento → RF05 receita → RF06 tags → RF09 página pública → RF13–RF15 app (consentimento, leitura, ficha) → RF16–RF18 lembretes → RF02/RF07 Início → RF10–RF12 portal → RF19/RF20 histórico |
| 3.2 | `/react-test` | Testes dos componentes web e mobile |
| 3.3 | `/test-coverage` | Fechar lacunas de cobertura |

### Etapa 4 — Qualidade contínua (após cada funcionalidade)
| Comando | Para quê |
|---|---|
| `/code-review` | Revisar as mudanças antes do commit |
| `/react-review` | Revisão específica de React / Next.js / React Native |
| `/ui-canvas` | Pré-visualizar a tela no navegador e comparar com o Figma |
| `/quality-gate` | Conferir contra os padrões do projeto |
| `/build-fix` ou `/react-build` | Quando o build quebrar |
| `/orch-fix-defect` | Para bugs: teste que reproduz → correção |

### Etapa 5 — Continuidade entre sessões
| Comando | Para quê |
|---|---|
| `/save-session` | Ao encerrar o dia |
| `/resume-session` | Ao retomar |
| `/learn-eval` | Guardar padrões úteis aprendidos |
| `/aside` | Dúvida rápida sem perder o contexto |

**Skills que o Claude Code ativa sozinho e valem lembrar:** `tdd-workflow`, `e2e-testing`, `documentation-lookup` (documentação atualizada de Expo, Next.js e Supabase), `security-review`.
