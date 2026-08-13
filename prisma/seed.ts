import bcrypt from "bcrypt";
import {
  FormaPagamento,
  PrismaClient,
  PrioridadeManutencao,
  Role,
  StatusCompra,
  StatusManutencao,
  StatusOrcamento,
} from "@prisma/client";
import { addDays } from "date-fns";

const prisma = new PrismaClient();

async function main() {
  if (process.env.ALLOW_DESTRUCTIVE_SEED !== "true") {
    throw new Error("Seed bloqueado. Defina ALLOW_DESTRUCTIVE_SEED=true para executar o seed demo.");
  }

  await prisma.manutencao.deleteMany();
  await prisma.orcamento.deleteMany();
  await prisma.compra.deleteMany();
  await prisma.cliente.deleteMany();
  await prisma.fornecedor.deleteMany();
  await prisma.usuario.deleteMany();

  const admin = await prisma.usuario.create({
    data: {
      nome: "Administrador",
      email: "admin@sistema.com",
      senhaHash: await bcrypt.hash("admin123", 12),
      role: Role.ADMIN,
    },
  });

  const fornecedor = await prisma.fornecedor.create({
    data: {
      nome: "Fornecedor Exemplo",
      cnpj: "12.345.678/0001-90",
      telefone: "(48) 3333-1111",
      email: "fornecedor@example.com",
      categoria: "Materiais",
      prazoMedioDias: 7,
      avaliacao: 4,
      observacoes: "Registro de exemplo para validacao do sistema.",
    },
  });

  const cliente = await prisma.cliente.create({
    data: {
      nome: "Cliente Exemplo",
      cnpj: "11.222.333/0001-44",
      telefone: "(48) 98888-1111",
      email: "cliente@example.com",
      observacoes: "Registro de exemplo para validacao do sistema.",
    },
  });

  await prisma.compra.create({
    data: {
      nome: "Compra de exemplo",
      fornecedorId: fornecedor.id,
      dataCompra: new Date(),
      prazoEntrega: addDays(new Date(), 7),
      status: StatusCompra.PENDENTE,
      formaPagamento: FormaPagamento.PIX,
      valor: "1250.00",
      observacoes: "Registro de exemplo para validacao do sistema.",
      criadoPorId: admin.id,
    },
  });

  await prisma.orcamento.create({
    data: {
      nome: "Orcamento de exemplo",
      clienteId: cliente.id,
      dataOrcamento: new Date(),
      valor: "3200.00",
      formaPagamento: FormaPagamento.PIX,
      temGarantia: true,
      prazoGarantiaDias: 90,
      prazoIniciarDias: 3,
      prazoEntregarDias: 10,
      oQueEstaIncluso: "Mao de obra, deslocamento e materiais basicos.",
      status: StatusOrcamento.EM_ANALISE,
      criadoPorId: admin.id,
      observacoes: "Orcamento de exemplo.",
    },
  });

  await prisma.manutencao.create({
    data: {
      titulo: "Manutencao de exemplo",
      equipamento: "Equipamento exemplo",
      local: "Oficina",
      responsavel: "Equipe interna",
      status: StatusManutencao.ABERTA,
      prioridade: PrioridadeManutencao.MEDIA,
      dataAbertura: new Date(),
      previsaoConclusao: addDays(new Date(), 5),
      descricao: "Registro de exemplo para validacao do sistema.",
      criadoPorId: admin.id,
    },
  });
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
