// Nome e textos do produto num lugar só — troque aqui se mudar a marca.
export const APP_NAME = "Talão";
export const APP_TAGLINE = "Orçamentos e compras da sua empresa, sem papel.";
export const APP_DESCRIPTION =
  "Monte orçamentos com itens, mande o link pro cliente aprovar e controle compras, entregas e boletos num lugar só.";

export const TRIAL_DIAS = 14;

export const PLANOS = {
  TESTE: { nome: "Teste grátis", preco: 0, maxUsuarios: 3 },
  ESSENCIAL: { nome: "Essencial", preco: 49, maxUsuarios: 3 },
  EQUIPE: { nome: "Equipe", preco: 99, maxUsuarios: null },
} as const;

// Contato comercial mostrado na página de assinatura (troque pelo seu).
export const CONTATO_VENDAS = {
  whatsapp: "5548999999999",
  email: "contato@lumienstudio.com.br",
};
export const FEITO_POR = { nome: "Lumien Studio", url: "https://lumienstudio.com.br" };
