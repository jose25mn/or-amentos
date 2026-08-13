import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { promisify } from "node:util";

import {
  normalizarCnpj,
  raizCnpj,
  type CandidatoReclameAqui,
  type EmpresaReclameAqui,
  type ResultadoReclameAqui,
  type TipoConfirmacao,
} from "@/lib/reclameaqui";

const execFileAsync = promisify(execFile);

const SEARCH_BASE = "https://api.reclameaqui.com.br/search-service/api/search-with-generic-analysis/company";
const COMPANY_BASE = "https://iosite.reclameaqui.com.br/raichu-io-site-v1/company/shortname";
const SITE_BASE = "https://www.reclameaqui.com.br/empresa";
const BRASIL_API = "https://brasilapi.com.br/api/cnpj/v1";

// O Reclame Aqui fica atras do Cloudflare, que barra o fetch nativo do Node pela
// impressao digital de TLS. O curl-impersonate resolve isso imitando o Chrome.
const CURL_IMPERSONATE =
  process.env.RA_CURL_IMPERSONATE ?? "/opt/curl-impersonate/curl_chrome116";

const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const TIMEOUT_MS = 20_000;

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const REPUTACOES: Record<string, string> = {
  RA1000: "RA1000",
  GREAT: "Ótima",
  GOOD: "Boa",
  REGULAR: "Regular",
  BAD: "Ruim",
  NOT_RECOMMENDED: "Não recomendada",
  SUSPENDED: "Suspensa",
  UNDER_REVIEW: "Em análise",
  NO_INDEX: "Sem reputação",
};

const ALIAS_REPUTACAO: Record<string, string> = {
  UNDER_ANALYSIS: "UNDER_REVIEW",
  ANALYSIS: "UNDER_REVIEW",
  NOINDEX: "NO_INDEX",
  NONE: "NO_INDEX",
};

type CacheEntry = { expiraEm: number; resultado: ResultadoReclameAqui };
const cache = new Map<string, CacheEntry>();

/**
 * Busca JSON passando pela protecao do Cloudflare.
 * Ordem: curl-impersonate (producao) -> leitor r.jina.ai -> fetch nativo.
 */
async function buscarJson(url: string): Promise<unknown | null> {
  const viaCurl = await viaCurlImpersonate(url);
  if (viaCurl !== null) return viaCurl;

  const viaLeitor = await viaJinaReader(url);
  if (viaLeitor !== null) return viaLeitor;

  return viaFetchNativo(url);
}

async function viaCurlImpersonate(url: string): Promise<unknown | null> {
  if (!existsSync(CURL_IMPERSONATE)) return null;
  try {
    const { stdout } = await execFileAsync(
      CURL_IMPERSONATE,
      ["-s", "--compressed", "-m", "20", "-H", "Referer: https://www.reclameaqui.com.br/", url],
      { timeout: TIMEOUT_MS, maxBuffer: 8 * 1024 * 1024 },
    );
    return extrairJson(stdout);
  } catch {
    return null;
  }
}

async function viaJinaReader(url: string): Promise<unknown | null> {
  try {
    // Sem User-Agent de propósito: o leitor repassa esse header ao destino e um
    // UA de navegador sem o TLS correspondente derruba a requisição no Cloudflare.
    const resposta = await fetch(`https://r.jina.ai/${url}`, {
      headers: { "x-respond-with": "text" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!resposta.ok) return null;
    return extrairJson(await resposta.text());
  } catch {
    return null;
  }
}

async function viaFetchNativo(url: string): Promise<unknown | null> {
  try {
    const resposta = await fetch(url, {
      headers: {
        "User-Agent": UA,
        Accept: "application/json, text/plain, */*",
        "Accept-Language": "pt-BR,pt;q=0.9",
        Referer: "https://www.reclameaqui.com.br/",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!resposta.ok) return null;
    return extrairJson(await resposta.text());
  } catch {
    return null;
  }
}

/** O leitor r.jina.ai devolve o JSON embrulhado em markdown. */
function extrairJson(texto: string): unknown | null {
  const limpo = texto.trim();
  if (!limpo || limpo.startsWith("<")) return null;

  const inicio = limpo.indexOf("{");
  const fim = limpo.lastIndexOf("}");
  if (inicio === -1 || fim <= inicio) return null;

  try {
    return JSON.parse(limpo.slice(inicio, fim + 1));
  } catch {
    return null;
  }
}

/**
 * Os indices vem como toString de mapa Java, nao como JSON:
 * "{finalScore=8.7, solvedPercentual=93.4, ...}"
 */
function parseIndiceJava(valor: unknown): Record<string, string> {
  if (typeof valor !== "string") return {};
  const conteudo = valor.trim().replace(/^\{/, "").replace(/\}$/, "");
  const campos: Record<string, string> = {};
  for (const par of conteudo.split(", ")) {
    const igual = par.indexOf("=");
    if (igual > 0) campos[par.slice(0, igual).trim()] = par.slice(igual + 1).trim();
  }
  return campos;
}

function paraNumero(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === "") return null;
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
}

/** O Reclame Aqui usa "--" como placeholder de campo vazio. */
function paraTexto(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const limpo = valor.trim();
  return limpo && limpo !== "--" ? limpo : null;
}

function normalizarReputacao(valor: unknown) {
  const bruto = String(valor ?? "").toUpperCase().trim();
  const status = ALIAS_REPUTACAO[bruto] ?? bruto;
  return {
    status: status in REPUTACOES ? status : "NO_INDEX",
    label: REPUTACOES[status] ?? REPUTACOES.NO_INDEX,
  };
}

type EmpresaBruta = {
  id?: unknown;
  name?: unknown;
  shortname?: unknown;
  logo?: unknown;
  documents?: unknown;
  ravLabel?: unknown;
  hasVerificada?: unknown;
  finalScore?: unknown;
  count?: unknown;
  solvedPercentual?: unknown;
  reputation?: unknown;
  city?: unknown;
  state?: unknown;
  mainSegmentTitle?: unknown;
  segmentTitle?: unknown;
};

function documentosDe(empresa: EmpresaBruta): string[] {
  if (!Array.isArray(empresa.documents)) return [];
  return empresa.documents
    .map((d) =>
      typeof d === "string" ? normalizarCnpj(d) : normalizarCnpj((d as { number?: string })?.number),
    )
    .filter((d) => d.length === 14);
}

function paraCandidato(empresa: EmpresaBruta): CandidatoReclameAqui {
  const shortname = String(empresa.shortname ?? "");
  return {
    nome: String(empresa.name ?? "").trim(),
    shortname,
    urlReclameAqui: `${SITE_BASE}/${shortname}/`,
    reputacaoLabel: normalizarReputacao(empresa.reputation).label,
    notaFinal: paraNumero(empresa.finalScore),
  };
}

function paraEmpresa(empresa: EmpresaBruta, cnpj: string): EmpresaReclameAqui {
  const shortname = String(empresa.shortname ?? "");
  const documentos = documentosDe(empresa);
  const reputacao = normalizarReputacao(empresa.reputation);
  const segmento =
    [empresa.mainSegmentTitle, empresa.segmentTitle]
      .map(paraTexto)
      .filter(Boolean)
      .join(" · ") || null;

  return {
    id: String(empresa.id ?? ""),
    nome: String(empresa.name ?? "").trim(),
    shortname,
    urlReclameAqui: `${SITE_BASE}/${shortname}/`,
    logo: paraTexto(empresa.logo),
    cnpj: documentos.includes(cnpj) ? cnpj : (documentos[0] ?? null),
    segmento,
    cidade: paraTexto(empresa.city),
    uf: paraTexto(empresa.state),
    verificada: empresa.hasVerificada === true || empresa.ravLabel === "SHOW_VERIFIED",
    reputacaoStatus: reputacao.status,
    reputacaoLabel: reputacao.label,
    notaFinal: paraNumero(empresa.finalScore),
    totalReclamacoes: paraNumero(empresa.count),
    percentualSolucao: paraNumero(empresa.solvedPercentual),
    percentualRespostas: null,
    percentualVoltariaNegocio: null,
    notaConsumidor: null,
    reclamacoes30Dias: null,
  };
}

/** Complementa com os indicadores de 6 meses da pagina da empresa. */
async function enriquecer(empresa: EmpresaReclameAqui): Promise<EmpresaReclameAqui> {
  if (!empresa.shortname) return empresa;

  const dados = (await buscarJson(`${COMPANY_BASE}/${encodeURIComponent(empresa.shortname)}`)) as
    | Record<string, unknown>
    | null;
  if (!dados) return empresa;

  const indice = parseIndiceJava(dados.companyIndex6Months ?? dados.companyIndex12Months);
  if (Object.keys(indice).length === 0) return empresa;

  return {
    ...empresa,
    notaFinal: paraNumero(indice.finalScore) ?? empresa.notaFinal,
    percentualSolucao: paraNumero(indice.solvedPercentual) ?? empresa.percentualSolucao,
    totalReclamacoes: paraNumero(indice.totalComplains) ?? empresa.totalReclamacoes,
    percentualRespostas: paraNumero(indice.answeredPercentual),
    percentualVoltariaNegocio: paraNumero(indice.dealAgainPercentual),
    notaConsumidor: paraNumero(indice.consumerScore),
    reclamacoes30Dias: paraNumero(indice.totalComplains30),
  };
}

/** Devolve null quando a consulta falhou, [] quando o Reclame Aqui nao tem resultado. */
async function pesquisar(termo: string): Promise<EmpresaBruta[] | null> {
  const url = `${SEARCH_BASE}?query=${encodeURIComponent(termo)}&size=20`;
  const dados = (await buscarJson(url)) as { companies?: unknown } | null;
  if (!dados || !Array.isArray(dados.companies)) return null;
  return dados.companies as EmpresaBruta[];
}

/**
 * Um mesmo CNPJ pode ter varias paginas no Reclame Aqui (marcas, loja fisica x
 * online). A pagina principal e a que concentra as reclamacoes.
 */
function ordenarPorRelevancia(empresas: EmpresaBruta[]): EmpresaBruta[] {
  return [...empresas].sort((a, b) => (paraNumero(b.count) ?? 0) - (paraNumero(a.count) ?? 0));
}

// Palavras que aparecem em quase toda razao social e so diluem a busca.
const RUIDO_RAZAO_SOCIAL = new Set([
  "ltda", "sa", "s", "a", "me", "epp", "eireli", "cia", "industria", "comercio",
  "distribuidora", "importadora", "exportadora", "produtos", "servicos",
  "representacoes", "e", "de", "da", "do", "dos", "das", "grupo", "brasil",
]);

/**
 * O indice de CNPJ do Reclame Aqui so cobre empresas verificadas, entao o nome
 * e o caminho principal para fornecedor pequeno. Nome comprido derruba a busca
 * ("Bausch Lomb" acha; "Bausch Lomb industria otica" nao), por isso vamos do
 * termo enxuto para o mais completo.
 */
function termosDeBusca(nome: string): string[] {
  const limpo = nome
    .normalize("NFD") // separa a acentuacao da letra base
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ") // remove acentos soltos e pontuacao de uma vez
    .replace(/\s+/g, " ")
    .trim();

  const tokens = limpo.split(" ").filter((t) => t && !RUIDO_RAZAO_SOCIAL.has(t));
  const termos = [
    tokens.slice(0, 3).join(" "),
    tokens.slice(0, 2).join(" "),
    tokens[0] ?? "",
    nome.trim(),
  ];

  return [...new Set(termos.filter((t) => t.length >= 3))];
}

/** Procura, na mesma leva de resultados, primeiro o CNPJ inteiro e depois a raiz. */
function casar(
  empresas: EmpresaBruta[],
  cnpj: string,
): { empresa: EmpresaBruta; confirmacao: TipoConfirmacao } | null {
  const raiz = raizCnpj(cnpj);

  const exatas = empresas.filter((e) => documentosDe(e).includes(cnpj));
  if (exatas.length > 0) {
    return { empresa: ordenarPorRelevancia(exatas)[0], confirmacao: "cnpj" };
  }

  const mesmaRaiz = empresas.filter((e) => documentosDe(e).some((d) => d.slice(0, 8) === raiz));
  if (mesmaRaiz.length > 0) {
    return { empresa: ordenarPorRelevancia(mesmaRaiz)[0], confirmacao: "raiz" };
  }

  return null;
}

/** Razao social / nome fantasia na Receita, usados quando o CNPJ nao bate direto. */
async function nomesNaReceita(cnpj: string): Promise<string[]> {
  try {
    const resposta = await fetch(`${BRASIL_API}/${cnpj}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!resposta.ok) return [];
    const dados = (await resposta.json()) as { razao_social?: string; nome_fantasia?: string };
    return [dados.nome_fantasia, dados.razao_social]
      .map((n) => (n ?? "").trim())
      .filter((n) => n.length >= 3);
  } catch {
    return [];
  }
}

export async function consultarReclameAqui(
  cnpjBruto: string,
  nomeCadastrado?: string,
): Promise<ResultadoReclameAqui> {
  const cnpj = normalizarCnpj(cnpjBruto);
  const consultadoEm = new Date().toISOString();

  if (cnpj.length !== 14) {
    return { encontrado: false, motivo: "CNPJ inválido.", candidatos: [], consultadoEm };
  }

  const chaveCache = `${cnpj}|${(nomeCadastrado ?? "").trim().toLowerCase()}`;
  const emCache = cache.get(chaveCache);
  if (emCache && emCache.expiraEm > Date.now()) return emCache.resultado;

  // 1) Busca pelo proprio CNPJ. So resolve para empresa verificada, porque o
  // indice de documento do Reclame Aqui nao cobre cadastro nao reivindicado.
  const porCnpj = await pesquisar(cnpj);

  if (porCnpj === null) {
    // Falha de transporte nao entra em cache: a proxima tentativa pode dar certo.
    return {
      encontrado: false,
      motivo: "Não foi possível consultar o Reclame Aqui agora. Tente de novo em instantes.",
      candidatos: [],
      consultadoEm,
    };
  }

  let acerto = casar(porCnpj, cnpj);
  let outras = porCnpj;

  // 2) Caminho principal para fornecedor pequeno: procura pelo nome e so aceita
  // o resultado se algum documento devolvido bater com o CNPJ ou com a raiz.
  if (!acerto) {
    const termos = [
      ...(nomeCadastrado ? termosDeBusca(nomeCadastrado) : []),
      ...(await nomesNaReceita(cnpj)).flatMap(termosDeBusca),
    ];

    for (const termo of [...new Set(termos)]) {
      const achados = await pesquisar(termo);
      if (!achados?.length) continue;
      if (outras.length === 0) outras = achados;

      acerto = casar(achados, cnpj);
      if (acerto) {
        outras = achados;
        break;
      }
    }
  }

  const resultado: ResultadoReclameAqui = acerto
    ? {
        encontrado: true,
        confirmacao: acerto.confirmacao,
        empresa: await enriquecer(paraEmpresa(acerto.empresa, cnpj)),
        candidatos: outras.filter((e) => e !== acerto.empresa).slice(0, 5).map(paraCandidato),
        consultadoEm,
      }
    : {
        encontrado: false,
        motivo: "Nenhuma empresa com esse CNPJ no Reclame Aqui.",
        candidatos: outras.slice(0, 5).map(paraCandidato),
        consultadoEm,
      };

  cache.set(chaveCache, { expiraEm: Date.now() + CACHE_TTL_MS, resultado });
  return resultado;
}
