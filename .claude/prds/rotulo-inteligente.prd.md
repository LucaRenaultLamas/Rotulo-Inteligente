# RotuloInteligente

> Fonte: `docs/PRD-base.md`. **O Figma é a fonte da verdade do design** (ver seção Design).

## Problema
Pacientes em tratamento com medicamentos manipulados, em especial idosos, esquecem os horários das doses e perdem a orientação de uso. O rótulo do manipulado tem pouco espaço e não existe bula pronta para cada fórmula. As farmácias de manipulação perdem o contato com o paciente depois que o produto sai do balcão e não têm dado de adesão. O custo de não resolver é tratamento mal seguido (doses esquecidas ou erradas) e farmácias sem diferenciação frente às grandes redes.

### Por que as alternativas atuais não resolvem
- **Alarme do celular / apps de lembrete genéricos:** o paciente idoso precisa digitar nome, dose e horários sozinho; erra ou desiste. Não conhecem a posologia da receita nem avisam quando ela muda.
- **Bula em PDF / site:** não existe para manipulados (cada fórmula é única) e não cabe no rótulo.
- **Ligação / WhatsApp da farmácia:** manual, não escala e não gera dado de adesão.
- **Diferencial:** encostar o celular no frasco já traz a posologia certa (da receita, cadastrada pela farmácia) e cria os lembretes sem digitar nada.

### Por que agora
- Lei 14.338/2022 abriu caminho para a bula digital — **hipótese a validar juridicamente**.
- Tags NFC baratas e leitura nativa no iPhone e no Android, sem app (link gravado na tag).
- Farmácias de manipulação buscam fidelização e diferenciação frente às grandes redes.

## Evidence
Sem evidência primária até o momento. Premissas:
- Pacientes de manipulados esquecem doses e perdem a orientação de uso → **Premissa — validar via entrevistas com pacientes (meta: 10).**
- Farmácias de manipulação recebem dúvidas recorrentes de "como tomar" e perdem contato pós-balcão → **Premissa — validar via entrevistas com farmácias (meta: 5).**
- Farmácias pagariam por um painel + tags para fidelizar e acompanhar adesão → **Premissa — validar via entrevistas com farmácias e piloto pago.**
- Pacientes idosos conseguem usar NFC/QR sem ajuda → **Premissa — validar via piloto (teste de uso com 5 pacientes).**

Evidência secundária (contexto, não validação):
- OMS, *Adherence to Long-Term Therapies* (2003): adesão média de ~50% em doenças crônicas em países desenvolvidos, menor em países em desenvolvimento. https://www.who.int/news/item/01-07-2003-failure-to-take-prescribed-medicine-for-chronic-diseases-is-a-massive-world-wide-problem

## Users
- **Primário — Paciente:** em tratamento com manipulado, foco em idosos. Gatilho: recebe o frasco com tag e um link da farmácia pelo WhatsApp; precisa saber como tomar e lembrar das doses.
- **Primário — Farmacêutico / atendente de farmácia de manipulação:** cadastra medicamento, paciente, consentimento e receita; grava e ativa a tag no balcão.
- **Secundário — Cuidador (familiar):** acompanha o paciente; no futuro, é avisado de doses esquecidas (fora do MVP).
- **Não é para (no MVP):** indústria farmacêutica, administrador da farmácia (Configurações/assinatura), administrador da plataforma (painel interno), farmácias que não sejam de manipulação.

## Hypothesis
Acreditamos que **uma tag NFC/QR no frasco, com a posologia da receita cadastrada pela farmácia e lembretes criados automaticamente,** vai **reduzir doses esquecidas e manter o vínculo da farmácia com o paciente** para **pacientes de manipulados (foco em idosos) e farmácias de manipulação**.
Saberemos que estamos certos quando, no piloto de **60 dias com 3–5 farmácias**, atingirmos as metas abaixo.

## Success Metrics
| Métrica | Meta | Como medir |
|---|---|---|
| Adesão às doses | ≥ 80% das doses tomadas na hora | Registros de dose (Tomei/Adiar/Pular) salvos no servidor, entre pacientes que criaram lembretes |
| Ativação de lembretes | ≥ 60% dos pacientes com tag criam lembretes | Pacientes com tag ativa × pacientes com lembretes confirmados |
| Disposição a pagar | ≥ 3 de 5 farmácias aceitam pagar após o piloto | Proposta comercial ao fim do piloto |
| Tempo para cadastrar receita e ativar tag (secundária) | TBD — needs validation via medição no piloto | Tempo entre início do cadastro da receita e confirmação da gravação |
| Uso de NFC/QR por idosos sem ajuda (secundária) | TBD — needs validation via teste de uso com 5 pacientes | Observação no piloto |

## Scope

**MVP (piloto)**

*Painel web da farmácia*
- RF01 — Login da farmácia (e-mail e senha).
- RF03 — Cadastro e edição de medicamentos com posologia padrão estruturada e resumo da bula.
- RF04 — Cadastro de paciente com cuidador opcional e coleta de consentimento LGPD (link no WhatsApp ou termo impresso), com registro auditável (data, hora, versão do termo, quem coletou).
- RF05 — Cadastro de receita com prescritor, validade, foto, posologia do paciente e vínculo com tag; bloqueado sem consentimento; aviso quando a posologia difere da padrão.
- RF06 — Gestão de tags: códigos únicos não adivinháveis, guia de gravação, confirmação de gravação, ciclo Gerada → Gravada → Ativa, última leitura, impressão de etiqueta.

*Página pública da tag*
- RF09 — Página pública mobile-first, sem login, só com a posologia padrão; nenhum dado do paciente.

*App mobile do paciente*
- RF13 — Boas-vindas com consentimento LGPD.
- **Identificação do paciente no app** — acesso pelo link da farmácia no WhatsApp + confirmação por código SMS de 6 dígitos (mesma lógica do RF10, sem o portal web). Necessário para exibir a posologia **da receita**.
- RF14 — Leitura da tag por NFC e QR code; abertura por link direto.
- RF15 — Ficha do medicamento com a origem da posologia ("Da receita" / "Posologia padrão").
- RF16 — Confirmar lembretes; alarme que toca no modo silencioso e no Foco (iOS 26+ via AlarmKit; notificação local como alternativa no iOS < 26 — confiabilidade a validar no iPhone 15).
- RF17 — Tela Hoje com doses do dia, progresso e barra de abas.
- RF18 — Alerta de dose (Tomei, Adiar 15 min, Pular dose), **com registro salvo no servidor** para medir adesão.

*Regras*
- Prioridade de posologia: receita vinculada → posologia da receita; senão → posologia padrão. Mudanças recalculam lembretes futuros e avisam o paciente.
- Posologia da receita nunca aparece na página pública.

*Operação do piloto*
- Desativar ou corrigir uma tag (ex.: recall, erro de cadastro) via suporte direto no banco, sem interface.

**Out of scope**
- RF02 / RF07 — Indicadores e pendências do Início — próximo marco após o piloto.
- RF10–RF12 — Portal web do paciente — o app cobre o piloto.
- RF19 — Histórico com PDF para o médico — os dados já são coletados no MVP; a tela vem depois.
- RF20 — Meus remédios / adicionar remédio pelo código — próximo marco.
- RF08 — Desativar código pela interface — no piloto, via suporte; ver pergunta em aberto.
- Aviso ao cuidador — marcado como "em breve" no design.
- Integração com ERP de farmácia — fora do MVP.
- Painel específico para a indústria — foco inicial em manipulação.
- Leitura automática da foto da receita (OCR) — fora do MVP.
- Pagamentos dentro do app — app gratuito para o paciente.
- Painel interno do administrador da plataforma — fora do Figma.
- Configurações e gestão de assinatura da farmácia — telas não desenhadas.

## Requisitos não funcionais (restrições)
- **LGPD e segurança:** dados de saúde criptografados; isolamento total entre farmácias e entre pacientes; registro auditável de consentimento; trilha de auditoria de acesso a receitas; direito de exclusão e portabilidade; coleta mínima de dados.
- **Hospedagem no Brasil** — prometido no design ("Dados hospedados no Brasil").
- **Privacidade da tag:** a URL contém só um código opaco; nenhum dado pessoal na tag ou na página pública.
- **Acessibilidade:** público idoso — letra grande, alto contraste, botões grandes, compatível com leitor de tela.
- **Desempenho:** página pública rápida em 4G.
- **Idioma:** português do Brasil.
- **Offline:** lembretes tocam sem internet; registros de dose (Tomei/Adiar/Pular) são salvos localmente e sincronizados quando houver conexão.

## Design
- **Arquivo Figma (fonte da verdade):** https://www.figma.com/design/QVuQn13uu9Q8iFwQ1T6apE/RotuloInteligente-%E2%80%93-Modelos-de-telas
- Toda tela parte do frame correspondente; divergência entre o produto e o Figma é bug.
- Mapeamento RF ↔ tela ↔ node-id: `docs/PRD-base.md`, seções 6 e 9. Consultar o frame pelo Figma MCP na hora de implementar cada tela.
- Telas ainda não desenhadas: listas de Pacientes e Receitas, Configurações, bula completa, ajustar horário, PDF para o médico.

## Delivery Milestones
<!-- Status: pending | in-progress | complete -->

| # | Marco | Resultado visível | Status | Plano |
|---|---|---|---|---|
| 1 | Farmácia ativa uma tag | Farmacêutico cadastra medicamento, paciente com consentimento e receita, e grava/ativa a tag (RF01, RF03–RF06) | in-progress | `.claude/plans/marco-1-farmacia-ativa-tag.plan.md` |
| 2 | Página pública da tag | Qualquer celular lê a tag/QR e vê a posologia padrão, cuidados e bula (RF09) | pending | — |
| 3 | Paciente identificado no app | Paciente entra pelo link do WhatsApp + SMS, lê a tag e vê a posologia **da sua receita** (RF13–RF15 + identificação) | pending | — |
| 4 | Lembretes e registro de doses | Paciente confirma lembretes, recebe alertas e registra doses; adesão mensurável no servidor (RF16–RF18) | pending | — |
| 5 | Piloto | 60 dias com 3–5 farmácias; metas de sucesso medidas | pending | — |
| 6 | Pós-piloto | Indicadores e pendências (RF02, RF07), portal web (RF10–RF12), histórico/PDF (RF19), meus remédios (RF20), RF08 na interface | pending | — |

## Open Questions
- [ ] Qual provedor envia o SMS de login e o link do WhatsApp? Quem paga o envio?
- [ ] A farmácia vê a adesão individual de cada paciente? Com qual consentimento?
- [ ] Como fica o paciente que encontra a tag sem ter sido cadastrado pela farmácia (posologia padrão, conta própria)?
- [ ] Modelo de cobrança do painel: por farmácia, por tag ou por volume?
- [ ] O domínio definitivo é `rotulo.app`?
- [ ] Quem desenha as telas que faltam (Pacientes, Receitas, Configurações, bula completa, ajustar horário, PDF)?
- [ ] Regulatório: Lei 14.338/2022 e normas da Anvisa (bula, rotulagem, manipulados) — o que pode constar no resumo e na bula completa, e quem responde pelo conteúdo?
- [ ] LGPD: base legal para dados de saúde, versões do termo, encarregado (DPO), RIPD, consentimento do cuidador.
- [ ] Validade jurídica do aceite por link de WhatsApp e do termo impresso.
- [ ] Lembretes e alertas configuram orientação farmacêutica?
- [ ] Alarme no iOS (RF16): o AlarmKit (iOS 26+) é confiável com vários alarmes agendados? Qual comportamento é aceitável no iOS < 26, onde só há notificação local?
- [ ] RF08: como desativar/corrigir um código (recall, erro) depois do piloto, e o que o paciente vê?
- [ ] Erro de transcrição: quem confere a posologia digitada pela farmácia antes de ativar a tag? (dupla checagem ou confirmação do farmacêutico responsável)
- [ ] Qual dispositivo Android usar nos testes de NFC (hoje só há um iPhone 15)?

## Risks
| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Posologia digitada errada pela farmácia chega ao paciente | Média | Alto (segurança do paciente) | Aviso de divergência da posologia padrão; definir dupla checagem antes de ativar a tag (pergunta em aberto) |
| Enquadramento regulatório (bula digital, orientação farmacêutica) impede ou limita o produto | Média | Alto | Parecer jurídico antes do piloto pago |
| Consentimento por WhatsApp sem validade jurídica | Média | Alto | Manter termo impresso como alternativa; parecer jurídico |
| Idosos não conseguem usar NFC/QR sem ajuda | Média | Alto | Teste de uso com 5 pacientes; QR impresso como alternativa; orientação no balcão |
| Confiabilidade do alarme no iOS | Média | Alto | Usar AlarmKit no iOS 26+ (toca no modo silencioso e no Foco; exige build nativo próprio); notificação local como alternativa no iOS < 26; testar cedo no iPhone 15 com vários alarmes agendados |
| Dado de saúde exposto na tela bloqueada (nome do remédio no título do alarme/notificação) | Alta | Alto (LGPD) | Texto neutro por padrão ("Hora do remédio"); nome do medicamento só com o aparelho desbloqueado; opção do paciente para mostrar o nome |
| Bloqueio irreversível de tag gravada errada | Média | Baixo | Testar em tags de teste; ler a tag antes de bloquear; correção via suporte no piloto |
| Leitura NFC no Android sem validação (sem aparelho de teste) | Alta | Médio | Conseguir aparelho Android antes do marco 3 |
| Custo de SMS/WhatsApp inviabiliza o preço | Baixa | Médio | Definir provedor e quem paga (pergunta em aberto) |

---
*Status: DRAFT — requirements only. Implementation planning pending via /plan.*
