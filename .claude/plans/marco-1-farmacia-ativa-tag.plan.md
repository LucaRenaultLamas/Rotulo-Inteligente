# Plan: Marco 1 — Farmácia ativa uma tag

**Source PRD**: `.claude/prds/rotulo-inteligente.prd.md`
**Selected Milestone**: 1 — Farmácia ativa uma tag (RF01, RF03–RF06)
**Complexity**: Large

## Summary
Criar o monorepo, o banco multi-farmácia com RLS e o painel web da farmácia. O farmacêutico faz login, cadastra medicamento, paciente com consentimento e receita, gera a tag, grava com iPhone + NFC Tools e confirma a gravação. A tag vira "Ativa" na primeira leitura, registrada por uma rota mínima `/t/[code]` (a página pública completa fica no Marco 2). Os tokens de design são extraídos do Figma para um pacote compartilhado com o app mobile (Marco 3).

## Decisões a confirmar antes de executar
| # | Decisão | Recomendação | Alternativa |
|---|---|---|---|
| D1 | Ambiente do banco | **Docker Desktop + Supabase local** para desenvolvimento e testes de RLS; projeto Supabase na nuvem (região São Paulo) só no fim do marco, para staging | Só nuvem (sem Docker): testes de RLS mais lentos e com risco de poluir dados |
| D2 | Apps web | **Um único app Next.js** (`apps/web`) com grupos de rotas: painel da farmácia e página pública `/t/[code]` (e o portal, depois) | Apps separados para painel e página pública (mais deploys e configuração duplicada) |
| D3 | Consentimento por WhatsApp no M1 | **Só termo impresso no M1** (registro auditável: data, hora, versão, quem coletou). A página de aceite por link não tem frame no Figma; o link do WhatsApp entra no M3 junto com a identificação do paciente | Criar agora uma página de aceite sem frame no Figma (viola "Figma é a fonte da verdade") |
| D4 | Dupla checagem da posologia (pergunta em aberto) | **Fora do M1**; decidir antes do piloto (M5). O aviso "posologia difere da padrão" do Figma entra no M1 | Incluir já uma etapa de confirmação do farmacêutico responsável (não está no Figma) |

## Patterns to Mirror
Projeto greenfield: só existem `docs/PRD-base.md` e o PRD. **Não há código para espelhar.** Os padrões abaixo são definidos neste marco e passam a ser a referência:

| Categoria | Fonte | Padrão |
|---|---|---|
| Naming | — (novo) | Tabelas e colunas em inglês, `snake_case`, plural; componentes React em `PascalCase`; textos da interface em pt-BR |
| Errors | — (novo) | Server Actions retornam `{ ok: true, data } \| { ok: false, error }`; mensagens amigáveis em pt-BR; nunca vazar erro do Postgres para a tela |
| Data access | — (novo) | Acesso ao banco só pelo cliente Supabase com a sessão do usuário (RLS sempre ativa); `service_role` nunca no app |
| Validation | — (novo) | Schemas Zod compartilhados entre formulário e Server Action |
| Tests | — (novo) | Vitest (unit), pgTAP (RLS e regras do banco), Playwright (E2E do fluxo) |

## Estrutura do monorepo
```
RotuloInteligente/
├─ apps/
│  └─ web/                    Next.js (App Router)
│     ├─ app/(painel)/        login, medicamentos, pacientes, receitas, tags
│     ├─ app/(publico)/t/[code]/   rota mínima: registra leitura (página completa no M2)
│     ├─ components/          Botão, Campo, Cartão, Etiqueta, Chave, Caixa de seleção,
│     │                       Navegação superior, Logo, Tabela (a partir do Figma)
│     └─ e2e/                 Playwright
├─ packages/
│  ├─ tokens/                 tokens do Figma → TS + variáveis CSS (web) e objeto (mobile no M3)
│  └─ db/                     tipos gerados do Supabase + formatação/validação do código da tag
├─ supabase/
│  ├─ migrations/
│  ├─ tests/                  pgTAP
│  └─ seed.sql                farmácia e usuários de teste
├─ docs/
├─ package.json · pnpm-workspace.yaml · turbo.json · .gitignore · .env.example
```
`apps/mobile` (Expo) é criado no M3. Nada é criado antes de ter uso (YAGNI).

## Esquema do banco (Marco 1)
| Tabela | Campos principais | Observações |
|---|---|---|
| `pharmacies` | name, cnpj, type (`manipulacao`) | |
| `pharmacy_members` | user_id → auth.users, pharmacy_id, role (`atendente`, `farmaceutico`, `admin`) | base de toda a RLS |
| `medications` | pharmacy_id, name, active_ingredient, concentration, form, anvisa_registry (null = manipulado), default_dose, default_frequency, default_duration, leaflet_summary, status (`rascunho`, `publicado`) | posologia padrão estruturada |
| `patients` | pharmacy_id, full_name, birth_date, phone (E.164, ex.: `+5511987654321`), email?, cpf?, caregiver_name?, caregiver_phone? (E.164) | coleta mínima; telefone normalizado na entrada e validado por `check` no banco. **Nota M3:** o login por SMS vai agrupar registros do mesmo telefone em farmácias diferentes — avaliar tabela `patient_accounts` no M3 |
| `consent_terms` | version, body, published_at | global, imutável |
| `consents` | patient_id, pharmacy_id, term_version, health_data (bool), caregiver_sharing (bool), method (`impresso`, `whatsapp`), status (`aguardando`, `consentiu`, `revogado`), collected_by, granted_at | `whatsapp` já existe no enum, sem uso no M1 |
| `prescriptions` | pharmacy_id, patient_id, medication_id, prescriber_name, prescriber_crm, issued_at, valid_until, photo_path, dose, frequency, schedule_times, duration, instructions, tag_id? | trigger bloqueia insert sem consentimento `consentiu` |
| `tags` | pharmacy_id, medication_id, code (12 caracteres, base32 Crockford, aleatório no banco), status (`gerada`, `gravada`, `ativa`, `desativada`), lot?, expires_on?, written_at, written_by, last_read_at | código único e não adivinhável (60 bits) |
| `audit_log` | actor, pharmacy_id, action, entity, entity_id, at, changed_fields (text[], ex.: `{phone,cpf}`) | trigger em insert/update/delete de pacientes, consentimentos, receitas e tags. **Nunca guarda valores**, só os nomes dos campos alterados, para não criar uma segunda cópia de dados sensíveis |

**RLS (todas as tabelas, ativada na mesma migração que cria a tabela)**
- Função `is_pharmacy_member(pharmacy_id)` (security definer, `search_path` fixo).
- select/insert/update: só membros da farmácia dona do registro. delete: proibido (use status); exceção futura para o direito de exclusão da LGPD.
- `consent_terms`: leitura para autenticados; escrita só por migração.
- `audit_log`: só insert por trigger; leitura para `admin` da farmácia.
- Storage: bucket privado `prescription-photos`, caminho `{pharmacy_id}/{prescription_id}`, política por membro; bucket configurado com `allowed_mime_types` = JPG, PNG, PDF e `file_size_limit` = 10 MB.
- Upload da foto da receita: o servidor confere o tipo real do arquivo (assinatura dos bytes, não só a extensão) e **remove os metadados EXIF** (podem conter GPS) de JPG/PNG antes de salvar; o navegador nunca envia direto ao bucket.
- Transições de status da tag por funções: `confirm_tag_written(tag_id)` e `register_tag_read(code)` (esta chamada pela rota pública, anônima, que só muda `gravada → ativa` e `last_read_at`, sem retornar dados).

## Extração dos tokens do Figma
1. Ler as variáveis e estilos do arquivo com o Figma MCP (`get_variable_defs`) nos frames Web 01–06 (`2:2`, `2:37`, `3:2`, `3:165`, `4:2`, `4:105`).
2. Normalizar em `packages/tokens`: cores (incluindo as cores das etiquetas "Da receita", "Posologia padrão" e status), tipografia, espaçamentos, raios e sombras.
3. Gerar `tokens.css` (variáveis CSS para a web) e `tokens.ts` (objeto tipado, reaproveitado pelo mobile no M3).
4. Se o Figma não tiver variáveis definidas, extrair os valores do `get_design_context` dos frames e registrar no pacote a origem de cada token (node-id).
5. Verificar contraste AA (público idoso) e registrar quais pares falham.

## Files to Change
| Arquivo | Ação | Por quê |
|---|---|---|
| `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.gitignore`, `.env.example` | CREATE | base do monorepo |
| `packages/tokens/*` | CREATE | tokens do Figma |
| `packages/db/*` | CREATE | tipos gerados e helpers do código da tag |
| `supabase/migrations/*` (5 migrações) | CREATE | esquema + RLS |
| `supabase/tests/*.sql` | CREATE | testes pgTAP de RLS e regras |
| `supabase/seed.sql` | CREATE | dados de teste |
| `apps/web/**` | CREATE | painel e rota `/t/[code]` |
| `.claude/prds/rotulo-inteligente.prd.md` | UPDATE | marco 1 → in-progress |

## Tasks

### Task 0: Pré-requisitos (≈ 30 min, com você)
- **Action**: `git init` e branch `feat/marco-1`; habilitar pnpm (`corepack enable`); instalar Docker Desktop (D1); Supabase CLI como dependência de desenvolvimento.
- **Validate**: `pnpm -v`, `docker info`, `pnpm supabase --version`.

### Task 1: Monorepo (≈ 1 h)
- **Action**: workspace pnpm + Turborepo; `apps/web` com Next.js, TypeScript strict e ESLint; scripts `dev`, `build`, `test`, `lint`, `typecheck`.
- **Validate**: `pnpm build && pnpm typecheck && pnpm lint`.

### Task 2: Tokens do Figma (≈ 1–2 h)
- **Action**: seção "Extração dos tokens" acima.
- **Validate**: teste unitário de que todos os tokens têm valor; relatório de contraste.

### Task 3: Banco — tenancy e RLS base (≈ 2 h)
- **Action**: migração com `pharmacies`, `pharmacy_members`, `is_pharmacy_member`, `audit_log`. TDD: escrever o pgTAP primeiro (usuário da farmácia A não vê dados da farmácia B).
- **Validate**: `pnpm supabase test db`.

### Task 4: Banco — medicamentos, pacientes, consentimento, receitas, tags (≈ 4–6 h)
- **Action**: uma migração por domínio, cada uma com RLS e pgTAP: isolamento entre farmácias, receita bloqueada sem consentimento, código da tag único com 12 caracteres, transições de status válidas, `register_tag_read` anônima sem vazar dados, bucket de fotos privado.
- **Validate**: `pnpm supabase test db`; `pnpm supabase db lint`; gerar tipos em `packages/db`.

### Task 5: Componentes base (≈ 3–4 h)
- **Action**: Botão (primário, secundário, grande), Campo, Cartão, Etiqueta, Chave, Caixa de seleção, Navegação superior, Logo e Tabela, usando os tokens e os frames do Figma.
- **Validate**: testes de componente (Vitest + Testing Library) e verificação de acessibilidade (rótulos, foco, contraste).

### Task 6: RF01 Login — frame `2:2` (≈ 2 h)
- **Action**: login por e-mail e senha, rotas do painel protegidas, sessão no servidor.
- **Validate**: E2E: login válido entra; inválido mostra erro em pt-BR; rota protegida redireciona.

### Task 7: RF03 Medicamentos — frame `3:2` (≈ 3 h)
- **Action**: lista, criar e editar; posologia padrão estruturada; resumo da bula; status Publicado.
- **Validate**: unit dos schemas Zod; E2E criar → publicar.

### Task 8: RF04 Paciente e consentimento — frame `3:165` (≈ 3–4 h)
- **Action**: cadastro com cuidador opcional; telefones normalizados para E.164 (+55) antes de salvar; consentimento por termo impresso (D3) com os dois itens, versão do termo, quem coletou e data/hora; status Aguardando → Consentiu.
- **Validate**: E2E; unit da normalização E.164 (formatos com e sem DDD, com máscara, inválidos); pgTAP do registro auditável e de que `audit_log` só contém nomes de campos, nunca valores.

### Task 9: RF05 Nova receita — frame `4:2` (≈ 4 h)
- **Action**: prescritor, validade, upload da foto (só JPG/PNG/PDF, até 10 MB, EXIF removido no servidor), posologia do paciente, aviso quando difere da padrão, resumo dos lembretes, vínculo com tag nova ou existente; bloqueio sem consentimento.
- **Validate**: E2E com e sem consentimento; unit da comparação com a posologia padrão; unit: JPG com GPS no EXIF sai sem EXIF, arquivo renomeado (ex.: `.exe` → `.jpg`) é recusado; E2E: upload > 10 MB e tipo não permitido mostram erro em pt-BR; pgTAP: bucket recusa tipo/tamanho fora do limite e membro de outra farmácia não lê a foto.

### Task 10: RF06 Tags NFC — frame `4:105` (≈ 4–5 h)
- **Action**: gerar tag (código + URL), guia de gravação (QR com o link, gravar URL, bloquear (aviso de irreversível), testar leitura, confirmar gravação), lista com status e última leitura, impressão de etiqueta (`8F3K-Q2X9-LM7T`). Rota `/t/[code]` chama `register_tag_read` e mostra uma página provisória.
- **Validate**: E2E gerar → confirmar gravação → acessar `/t/[code]` → status Ativa; **teste manual com iPhone 15 + NFC Tools em tag de teste (sem bloquear)**.

### Task 11: Revisão (≈ 1–2 h)
- **Action**: agentes `code-reviewer`, `security-reviewer` (RLS, upload, rota anônima) e `database-reviewer`; corrigir CRITICAL e HIGH.
- **Validate**: cobertura ≥ 80% e todos os testes verdes.

**Estimativa total:** ≈ 30–40 h de execução, 4 a 6 dias de trabalho.

## Validation
```bash
pnpm install
pnpm lint && pnpm typecheck
pnpm test                 # Vitest
pnpm supabase test db     # pgTAP: RLS e regras
pnpm --filter web e2e     # Playwright: fluxo completo do marco
pnpm build
```

## Risks
| Risco | Probabilidade | Mitigação |
|---|---|---|
| RLS com brecha entre farmácias | Média | pgTAP escrito antes de cada tabela; `security-reviewer` no fim |
| Rota anônima `/t/[code]` vira vetor de enumeração ou abuso | Média | código de 60 bits aleatório; função só muda status e não retorna dados; limite de taxa a definir no M2 |
| Figma sem variáveis definidas (só valores soltos) | Média | extrair do `get_design_context` e registrar a origem de cada token |
| Docker não roda na máquina (Windows 10) | Baixa | alternativa D1: projeto Supabase na nuvem só para desenvolvimento |
| Telas não desenhadas (listas de Pacientes e Receitas) são necessárias para navegar | Alta | usar o componente Tabela do Figma com layout mínimo e marcar como "provisório — aguardando Figma" |
| Criptografia de dados de saúde além da criptografia em repouso do Supabase | Média | registrar como pergunta: precisa de criptografia por coluna (ex.: CPF, foto da receita)? |
| Auditoria de **leitura** de receitas não é possível só com triggers | Alta | M1 audita escrita; leitura auditada via função dedicada a decidir no M3 |

## Acceptance
- [ ] Farmacêutico faz login, cadastra medicamento, paciente com consentimento e receita, e grava/ativa uma tag real com iPhone + NFC Tools
- [ ] Usuário de uma farmácia não acessa dados de outra (pgTAP)
- [ ] Receita não é criada sem consentimento
- [ ] Telas conferidas com os frames do Figma
- [ ] Tokens em `packages/tokens`, prontos para o mobile
- [ ] Validação completa verde, cobertura ≥ 80%
