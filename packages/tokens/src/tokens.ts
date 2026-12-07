/**
 * Design tokens do RotuloInteligente.
 *
 * Fonte: Figma "RotuloInteligente – Modelos de telas" (QVuQn13uu9Q8iFwQ1T6apE).
 * O arquivo não tem variáveis do Figma; os valores foram extraídos das telas
 * Web 01–06 (2:2, 2:37, 3:2, 3:165, 4:2, 4:105) e da etiqueta "Da receita" do
 * App 03 (5:79). Cada grupo cita um node-id de exemplo.
 *
 * Sombras: nenhuma tela web usa sombra; o grupo fica de fora até aparecer no Figma.
 * Escala mobile (tipos 19/34 px, raios 14/18 px) entra no M3.
 */

const status = {
  /** Etiquetas Ativa / Publicado / Consentiu (4:198, 3:116, 4:43) */
  success: { bg: "#e5f5ea", fg: "#1c7c3a" },
  /** Etiquetas Gravada / Gravar / Vencendo / Aguardando (4:186, 2:108, 3:237) */
  warning: { bg: "#fff3e3", fg: "#b85c00" },
  /** Etiqueta Pendente (2:128) */
  danger: { bg: "#fdecea", fg: "#b3261e" },
  /** Etiqueta Gerada (4:174) */
  info: { bg: "#e6eefb", fg: "#2457a6" },
  /** Etiqueta Posologia padrão (2:138) */
  neutral: { bg: "#eef2f4", fg: "#5b6b73" },
} as const;

export const tokens = {
  color: {
    /** Botão primário, links, títulos de seção (2:32, 2:31, 4:37) */
    primary: "#0b6e69",
    /** Quadrado da marca "R" (2:5) */
    brandMark: "#2bb3a3",
    surface: {
      /** Fundo das telas do painel (2:37) */
      page: "#f6f8f9",
      /** Cartões, topo, inputs (2:71) */
      card: "#ffffff",
      /** Menu lateral e painel de apresentação do login (2:38, 2:2) */
      sidebar: "#0e2f36",
      /** Item ativo do menu (2:44) */
      sidebarActive: "#1b4a52",
      /** Linha selecionada da tabela (3:53) */
      rowSelected: "#f1f8f7",
      /** Área da nova tag (4:92) */
      dropzone: "#f4fbfa",
    },
    text: {
      /** Texto principal (2:15) */
      primary: "#14232b",
      /** Texto secundário, cabeçalho de tabela (2:16, 2:95) */
      secondary: "#5b6b73",
      /** Rótulo de campo (2:18) */
      label: "#33454e",
      /** Placeholder (3:40) */
      placeholder: "#8a99a0",
      /** Texto sobre primário (2:33) */
      onPrimary: "#ffffff",
      /** Itens do menu lateral e subtítulo do login (2:47, 2:10) */
      onSidebar: "#cfe3e1",
      /** CNPJ no rodapé do menu (2:59) */
      onSidebarMuted: "#9dbdba",
      /** Rodapé "Dados hospedados no Brasil" do login (2:11) */
      onSidebarSubtle: "#7fa3a0",
    },
    border: {
      /** Cartões, botão secundário, topo (2:71, 2:146) */
      default: "#dce3e7",
      /** Inputs (2:19) */
      input: "#c9d3d8",
      /** Separador das linhas da tabela (2:102) */
      subtle: "#eef2f4",
      /** Caixa de seleção desmarcada, passo pendente (3:247, 4:332) */
      control: "#9aa9b0",
      /** Borda tracejada da nova tag (4:92) */
      dropzone: "#9ccfc9",
      /** Divisor do rodapé do menu lateral (2:57) */
      sidebar: "#23474e",
    },
    status,
    /** Avisos em bloco (2:152 info, 4:88 atenção) */
    notice: {
      info: { bg: "#e3f2f0", fg: "#0a4f4b" },
      warning: { bg: "#fff3e3", fg: "#7a3d00" },
    },
    /** Avatar do usuário (2:66) */
    avatar: { bg: "#e3f2f0", fg: "#0b6e69" },
    /** Etiquetas de domínio → paleta de status */
    badge: {
      fromPrescription: status.success,
      defaultDosage: status.neutral,
      tagGenerated: status.info,
      tagWritten: status.warning,
      tagActive: status.success,
    },
  },
  font: {
    family: { sans: "Inter, system-ui, sans-serif" },
    weight: { regular: "400", semibold: "600", bold: "700" },
    size: {
      /** Número do passo (4:325) */
      "2xs": "11px",
      /** Etiquetas, cabeçalho de tabela, dicas (2:109, 2:95) */
      xs: "12px",
      /** Rótulo de campo, título de seção (2:18, 4:37) */
      sm: "13px",
      /** Texto de tabela e aviso (2:104, 2:153) */
      md: "14px",
      /** Input, botão, menu (2:20, 2:33, 2:47) */
      base: "15px",
      /** Título de cartão (2:90) */
      lg: "17px",
      /** Subtítulo do login (2:10) */
      lead: "18px",
      /** Título da página (2:64) */
      xl: "22px",
      /** Código da tag (4:94) */
      "2xl": "24px",
      /** Título do login (2:15) */
      "3xl": "26px",
      /** Número dos cartões de resumo (2:73) */
      "4xl": "32px",
      /** Chamada do login (2:9) */
      display: "44px",
    },
    lineHeight: {
      normal: "normal",
      /** Chamada do login (2:9) */
      tight: "1.15",
      /** Aviso, instruções (2:153, 4:87) */
      body: "1.45",
      /** Subtítulo do login (2:10) */
      relaxed: "1.5",
      /** Resumo da receita (4:99) */
      loose: "1.6",
    },
    letterSpacing: {
      /** Cabeçalho de tabela 0.48/12 e código da tag 0.96/24 (2:95, 4:94) */
      wide: "0.04em",
      /** Título de seção em caixa alta 0.65/13 (4:37) */
      wider: "0.05em",
    },
  },
  /** Espaçamentos usados nos frames (gap/padding), em px */
  space: {
    "2": "2px",
    "4": "4px",
    "6": "6px",
    "8": "8px",
    "10": "10px",
    "11": "11px",
    "12": "12px",
    "14": "14px",
    "16": "16px",
    "18": "18px",
    "20": "20px",
    "22": "22px",
    "24": "24px",
    "28": "28px",
    "32": "32px",
    "72": "72px",
  },
  radius: {
    /** Caixa de seleção (2:27) */
    sm: "5px",
    /** Input, botão, item de menu (2:19, 2:32) */
    md: "8px",
    /** Aviso, marca do login (2:152, 2:5) */
    lg: "10px",
    /** Cartão (2:71) */
    xl: "12px",
    /** Etiqueta, avatar, passo numerado (2:108, 2:66, 4:324) */
    full: "999px",
  },
  size: {
    /** Botão e input padrão (2:19, 2:144) */
    control: "42px",
    /** Botão "Entrar" (2:32) */
    controlLg: "48px",
    /** Caixa de seleção (2:27) */
    checkbox: "20px",
    /** Passo numerado (4:324) */
    step: "22px",
    /** Avatar (2:66) */
    avatar: "36px",
    /** Menu lateral (2:38) */
    sidebar: "248px",
    /** Barra do topo (2:61) */
    topbar: "72px",
  },
} as const;

export type Tokens = typeof tokens;
