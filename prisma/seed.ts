import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcrypt";
import { FormaPagamento, Prisma, PrismaClient, Role, StatusCompra, StatusOrcamento } from "@prisma/client";
import { addDays, subDays } from "date-fns";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const meioDia = (date: Date) => new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12));

async function criarEmpresaDemo(params: { nome: string; email: string; senha: string; prefixo: string }) {
  const senhaHash = await bcrypt.hash(params.senha, 10);
  const empresa = await prisma.empresa.create({
    data: {
      nome: params.nome,
      cnpj: "12.345.678/0001-90",
      telefone: "(48) 3524-0000",
      email: params.email,
      cidade: "Criciúma, SC",
      plano: "TESTE",
      testeAte: addDays(new Date(), 9),
      termosOrcamento:
        "Valores válidos até a data indicada. Serviço iniciado após aprovação. Materiais extras não listados serão orçados à parte.",
    },
  });

  const admin = await prisma.usuario.create({
    data: { empresaId: empresa.id, nome: "Rafael Martins", email: params.email, senhaHash, role: Role.ADMIN },
  });
  await prisma.usuario.create({
    data: { empresaId: empresa.id, nome: "Laura Vendas", email: `vendas@${params.prefixo}.demo`, senhaHash, role: Role.VENDEDOR },
  });
  const comprador = await prisma.usuario.create({
    data: { empresaId: empresa.id, nome: "Marcos Compras", email: `compras@${params.prefixo}.demo`, senhaHash, role: Role.COMPRADOR },
  });

  const fornecedores = await Promise.all(
    [
      { nome: "Distribuidora Litoral", categoria: "Materiais", prazoMedioDias: 4, avaliacao: 4 },
      { nome: "Casa do Aço Sul", categoria: "Materiais", prazoMedioDias: 7, avaliacao: 5 },
      { nome: "Elétrica Central", categoria: "Equipamentos", prazoMedioDias: 3, avaliacao: 4 },
      { nome: "Gás Frio Refrigeração", categoria: "Materiais", prazoMedioDias: 2, avaliacao: 3 },
    ].map((f) => prisma.fornecedor.create({ data: { ...f, empresaId: empresa.id, telefone: "(48) 3333-1111" } })),
  );

  const clientes = await Promise.all(
    [
      { nome: "Clínica Bem Viver", telefone: "(48) 99812-4410", email: "adm@bemviver.com.br" },
      { nome: "Restaurante Sabor da Ilha", telefone: "(48) 98888-4444" },
      { nome: "Escola Nova Geração", telefone: "(48) 98888-5555", email: "adm@novageracao.com.br" },
      { nome: "Marina Souza", telefone: "(48) 99102-3344" },
      { nome: "Oficina Central Motors", telefone: "(48) 98888-3333" },
    ].map((c) => prisma.cliente.create({ data: { ...c, empresaId: empresa.id } })),
  );

  const modelos = [
    { titulo: "Manutenção preventiva — 3 aparelhos", itens: [["Higienização split 12.000 BTUs", "un", 3, 260], ["Recarga de gás R-410A", "kg", 1.5, 160]] },
    { titulo: "Instalação de split 18.000 BTUs", itens: [["Instalação padrão", "un", 1, 650], ["Tubulação de cobre", "m", 6, 85], ["Suporte de condensadora", "un", 1, 140]] },
    { titulo: "Troca de compressor câmara fria", itens: [["Compressor 2 HP", "un", 1, 3200], ["Mão de obra", "h", 6, 120]] },
    { titulo: "Contrato mensal de manutenção", itens: [["Visita técnica mensal", "un", 1, 480]] },
    { titulo: "Conserto de vazamento", itens: [["Localização e solda", "un", 1, 380], ["Recarga de gás", "kg", 1, 160]] },
  ] as const;

  const status: StatusOrcamento[] = [
    "AGUARDANDO_RETORNO",
    "APROVADO",
    "EM_EXECUCAO",
    "AGUARDANDO_RETORNO",
    "REPROVADO",
    "CONCLUIDO",
    "EM_ANALISE",
    "APROVADO",
    "CONCLUIDO",
    "APROVADO",
  ];

  for (let i = 0; i < status.length; i += 1) {
    const modelo = modelos[i % modelos.length];
    const data = subDays(new Date(), i * 13 + 1);
    const subtotal = modelo.itens.reduce((acc, [, , q, v]) => acc + q * v, 0);
    const desconto = i % 3 === 0 ? 50 : 0;
    const aprovado = ["APROVADO", "EM_EXECUCAO", "CONCLUIDO"].includes(status[i]);
    const respondidoLink = i === 1 || i === 4;
    await prisma.orcamento.create({
      data: {
        empresaId: empresa.id,
        numero: i + 1,
        titulo: modelo.titulo,
        clienteId: clientes[i % clientes.length].id,
        dataOrcamento: data,
        validoAte: addDays(data, 15),
        subtotal: new Prisma.Decimal(subtotal),
        desconto: new Prisma.Decimal(desconto),
        valor: new Prisma.Decimal(subtotal - desconto),
        formaPagamento: [FormaPagamento.PIX, FormaPagamento.BOLETO, FormaPagamento.CARTAO_CREDITO][i % 3],
        temGarantia: i % 2 === 0,
        prazoGarantiaDias: i % 2 === 0 ? 90 : null,
        prazoIniciarDias: 2,
        prazoEntregarDias: 1 + (i % 4),
        oQueEstaIncluso: "Mão de obra, deslocamento e teste de funcionamento.",
        condicoes: empresa.termosOrcamento,
        status: status[i],
        dataAprovacao: aprovado ? addDays(data, 1) : null,
        aprovadoPorId: aprovado && !respondidoLink ? admin.id : null,
        visualizadoEm: status[i] === "EM_ANALISE" ? null : i === 3 ? null : addDays(data, 0),
        respostaNome: respondidoLink ? "Marina Souza" : null,
        respostaEm: respondidoLink ? addDays(data, 1) : null,
        respostaCliente: i === 4 ? "Vamos deixar para o ano que vem." : null,
        criadoPorId: admin.id,
        itens: {
          create: modelo.itens.map(([descricao, unidade, quantidade, valorUnitario], ordem) => ({
            ordem,
            descricao,
            unidade,
            quantidade: new Prisma.Decimal(quantidade),
            valorUnitario: new Prisma.Decimal(valorUnitario),
          })),
        },
      },
    });
  }

  const compras = [
    { d: 2, venc: 0, desc: "Tubos e conexões", valor: 1284.9, pago: false, status: StatusCompra.PENDENTE, prazo: 1 },
    { d: 5, venc: 2, desc: "Chapas galvanizadas", valor: 3420, pago: false, status: StatusCompra.CHEGOU, prazo: -2 },
    { d: 9, venc: 6, desc: "Cabos 4mm", valor: 612.4, pago: false, status: StatusCompra.CHEGOU, prazo: -6 },
    { d: 14, venc: -3, desc: "Gás R-410A (cilindro)", valor: 980, pago: false, status: StatusCompra.PENDENTE, prazo: -4 },
    { d: 30, venc: -10, desc: "Ferramentas", valor: 1490, pago: true, status: StatusCompra.CHEGOU, prazo: -25 },
    { d: 45, venc: -20, desc: "Compressores", valor: 6400, pago: true, status: StatusCompra.CHEGOU, prazo: -38 },
    { d: 70, venc: -45, desc: "EPIs", valor: 540, pago: true, status: StatusCompra.CHEGOU, prazo: -66 },
    { d: 100, venc: -80, desc: "Tubulação de cobre", valor: 2210, pago: true, status: StatusCompra.CHEGOU, prazo: -95 },
    { d: 130, venc: -110, desc: "Suportes", valor: 780, pago: true, status: StatusCompra.CHEGOU, prazo: -125 },
  ];

  for (let i = 0; i < compras.length; i += 1) {
    const c = compras[i];
    const hoje = new Date();
    await prisma.compra.create({
      data: {
        empresaId: empresa.id,
        numero: i + 1,
        descricao: c.desc,
        fornecedorId: fornecedores[i % fornecedores.length].id,
        dataCompra: meioDia(subDays(hoje, c.d)),
        prazoEntrega: meioDia(addDays(hoje, c.prazo)),
        status: c.status,
        formaPagamento: i % 4 === 3 && c.pago ? FormaPagamento.PIX : FormaPagamento.BOLETO,
        vencimentoBoleto: i % 4 === 3 && c.pago ? null : meioDia(addDays(hoje, c.venc)),
        pagoEm: c.pago ? subDays(hoje, c.d - 5) : null,
        valor: new Prisma.Decimal(c.valor),
        criadoPorId: comprador.id,
      },
    });
  }

  await prisma.empresa.update({
    where: { id: empresa.id },
    data: { proximoNumeroOrcamento: status.length + 1, proximoNumeroCompra: compras.length + 1 },
  });

  return empresa;
}

async function main() {
  if (process.env.ALLOW_DESTRUCTIVE_SEED !== "true") {
    throw new Error("Seed bloqueado. Defina ALLOW_DESTRUCTIVE_SEED=true para apagar tudo e criar os dados de demonstração.");
  }

  await prisma.orcamento.deleteMany();
  await prisma.compra.deleteMany();
  await prisma.cliente.deleteMany();
  await prisma.fornecedor.deleteMany();
  await prisma.usuario.deleteMany();
  await prisma.empresa.deleteMany();

  await criarEmpresaDemo({ nome: "Frio Certo Climatização", email: "demo@talao.demo", senha: "demo1234", prefixo: "friocerto" });
  await criarEmpresaDemo({ nome: "Outra Empresa Ltda", email: "outra@talao.demo", senha: "demo1234", prefixo: "outra" });

  console.log("Seed pronto. Entre com demo@talao.demo / demo1234");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
