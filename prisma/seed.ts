import bcrypt from "bcrypt";
import { FormaPagamento, PrismaClient, Role, StatusCompra, StatusOrcamento } from "@prisma/client";
import { addDays, subDays } from "date-fns";

const prisma = new PrismaClient();

async function main() {
  if (process.env.ALLOW_DESTRUCTIVE_SEED !== "true") {
    throw new Error("Seed bloqueado. Defina ALLOW_DESTRUCTIVE_SEED=true para executar o seed demo.");
  }

  await prisma.orcamento.deleteMany();
  await prisma.compra.deleteMany();
  await prisma.cliente.deleteMany();
  await prisma.fornecedor.deleteMany();
  await prisma.usuario.deleteMany();

  const senhaHash = await bcrypt.hash("admin123", 12);

  const admin = await prisma.usuario.create({
    data: {
      nome: "Administrador",
      email: "admin@sistema.com",
      senhaHash,
      role: Role.ADMIN,
    },
  });

  const comprador = await prisma.usuario.create({
    data: {
      nome: "Marcos Compras",
      email: "compras@sistema.com",
      senhaHash: await bcrypt.hash("compras123", 12),
      role: Role.COMPRADOR,
    },
  });

  const vendedor = await prisma.usuario.create({
    data: {
      nome: "Laura Vendas",
      email: "vendas@sistema.com",
      senhaHash: await bcrypt.hash("vendas123", 12),
      role: Role.VENDEDOR,
    },
  });

  const fornecedores = await prisma.$transaction([
    prisma.fornecedor.create({ data: { nome: "Casa do Aço Sul", cnpj: "12.345.678/0001-90", telefone: "(48) 3333-1111", email: "contato@acasul.com.br", categoria: "Materiais", prazoMedioDias: 7, avaliacao: 4, observacoes: "Entrega estável para metais." } }),
    prisma.fornecedor.create({ data: { nome: "Servtec Manutenção", cnpj: "23.456.789/0001-01", telefone: "(48) 3333-2222", email: "atendimento@servtec.com.br", categoria: "Serviços", prazoMedioDias: 3, avaliacao: 5 } }),
    prisma.fornecedor.create({ data: { nome: "Prime Equipamentos", cnpj: "34.567.890/0001-12", telefone: "(48) 3333-3333", email: "vendas@primeequip.com.br", categoria: "Equipamentos", prazoMedioDias: 12, avaliacao: 3 } }),
    prisma.fornecedor.create({ data: { nome: "ByteWorks Tecnologia", cnpj: "45.678.901/0001-23", telefone: "(48) 3333-4444", email: "comercial@byteworks.com.br", categoria: "Tecnologia", prazoMedioDias: 5, avaliacao: 5 } }),
    prisma.fornecedor.create({ data: { nome: "Logística Vale Verde", cnpj: "56.789.012/0001-34", telefone: "(48) 3333-5555", email: "contato@valeverde.com.br", categoria: "Outros", prazoMedioDias: 10, avaliacao: 4 } }),
  ]);

  const clientes = await prisma.$transaction([
    prisma.cliente.create({ data: { nome: "Construtora Horizonte", cnpj: "11.222.333/0001-44", telefone: "(48) 98888-1111", email: "compras@horizonte.com.br" } }),
    prisma.cliente.create({ data: { nome: "Clínica Vida Plena", cnpj: "22.333.444/0001-55", telefone: "(48) 98888-2222", email: "diretoria@vidaplena.com.br" } }),
    prisma.cliente.create({ data: { nome: "Oficina Central Motors", cnpj: "33.444.555/0001-66", telefone: "(48) 98888-3333", email: "financeiro@centralmotors.com.br" } }),
    prisma.cliente.create({ data: { nome: "Restaurante Sabor da Ilha", cnpj: "44.555.666/0001-77", telefone: "(48) 98888-4444", email: "gerencia@sabordailha.com.br" } }),
    prisma.cliente.create({ data: { nome: "Escola Nova Geração", cnpj: "55.666.777/0001-88", telefone: "(48) 98888-5555", email: "administrativo@novageracao.com.br" } }),
  ]);

  const comprasData = Array.from({ length: 10 }).map((_, index) => {
    const fornecedor = fornecedores[index % fornecedores.length];
    const dataCompra = subDays(new Date(), index * 8);
    const formaPagamento = [
      FormaPagamento.BOLETO,
      FormaPagamento.PIX,
      FormaPagamento.CARTAO_CREDITO,
      FormaPagamento.TRANSFERENCIA,
      FormaPagamento.PARCELADO,
    ][index % 5];
    const status = [StatusCompra.PENDENTE, StatusCompra.CHEGOU, StatusCompra.CANCELADO][index % 3];

    return {
      fornecedorId: fornecedor.id,
      dataCompra,
      prazoEntrega: addDays(dataCompra, 5 + (index % 7)),
      status,
      formaPagamento,
      vencimentoBoleto: formaPagamento === FormaPagamento.BOLETO ? addDays(new Date(), (index % 4) - 1) : null,
      valor: (1250 + index * 370.45).toFixed(2),
      observacoes: `Compra de exemplo ${index + 1}`,
      criadoPorId: comprador.id,
    };
  });

  for (const compra of comprasData) {
    await prisma.compra.create({ data: compra });
  }

  const statuses = [
    StatusOrcamento.EM_ANALISE,
    StatusOrcamento.APROVADO,
    StatusOrcamento.REPROVADO,
    StatusOrcamento.AGUARDANDO_RETORNO,
    StatusOrcamento.EM_EXECUCAO,
    StatusOrcamento.CONCLUIDO,
    StatusOrcamento.CANCELADO,
    StatusOrcamento.APROVADO,
  ];

  for (let index = 0; index < 8; index += 1) {
    const status = statuses[index];
    const aprovado =
      status === StatusOrcamento.APROVADO ||
      status === StatusOrcamento.EM_EXECUCAO ||
      status === StatusOrcamento.CONCLUIDO;
    const dataOrcamento = subDays(new Date(), index * 6);

    await prisma.orcamento.create({
      data: {
        clienteId: clientes[index % clientes.length].id,
        dataOrcamento,
        valor: (3200 + index * 890.9).toFixed(2),
        formaPagamento: [FormaPagamento.PIX, FormaPagamento.BOLETO, FormaPagamento.CARTAO_DEBITO, FormaPagamento.TRANSFERENCIA][index % 4],
        temGarantia: index % 2 === 0,
        prazoGarantiaDias: index % 2 === 0 ? 90 : null,
        prazoIniciarDias: 3 + index,
        prazoEntregarDias: 10 + index * 2,
        oQueEstaIncluso: "Mão de obra, deslocamento e materiais básicos.",
        status,
        aprovadoPorId: aprovado ? admin.id : null,
        dataAprovacao: aprovado ? addDays(dataOrcamento, 2) : null,
        criadoPorId: vendedor.id,
        observacoes: `Orçamento ${index + 1} com observações operacionais.`,
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
