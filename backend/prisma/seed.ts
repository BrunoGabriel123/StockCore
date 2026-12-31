import { MovementType, PrismaClient, ProductStatus, UserRole, UserStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: 'Eletrônicos', description: 'Equipamentos e periféricos' },
  { name: 'Alimentos', description: 'Itens de consumo' },
  { name: 'Limpeza', description: 'Higiene e limpeza' },
  { name: 'Vestuário', description: 'Uniformes e vestuário' },
  { name: 'Outros', description: 'Demais itens' },
];

async function main() {
  const passwordHash = await bcrypt.hash('Dev@12345', 10);
  const devUser = await prisma.user.upsert({
    where: { email: 'dev@stockcore.local' },
    update: {},
    create: {
      name: 'Responsável Dev',
      email: 'dev@stockcore.local',
      passwordHash,
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
    },
  });

  for (const cat of CATEGORIES) {
    await prisma.category.upsert({
      where: { name: cat.name },
      update: { description: cat.description },
      create: cat,
    });
  }

  const categories = await prisma.category.findMany();
  const byName = new Map(categories.map((c) => [c.name, c.id]));

  const productsSeed = [
    {
      name: 'Notebook Pro 15',
      sku: 'ELC-NB-001',
      description: 'Notebook corporativo 16GB RAM, SSD 512GB.',
      category: 'Eletrônicos',
      quantity: 12,
      minStock: 5,
      unitCost: 4299.9,
    },
    {
      name: 'Mouse sem fio',
      sku: 'ELC-MS-042',
      description: 'Mouse ergonômico Bluetooth.',
      category: 'Eletrônicos',
      quantity: 3,
      minStock: 10,
      unitCost: 89.9,
    },
    {
      name: 'Café torrado 500g',
      sku: 'ALI-CF-100',
      description: 'Café especial para escritório.',
      category: 'Alimentos',
      quantity: 48,
      minStock: 20,
      unitCost: 24.5,
    },
    {
      name: 'Água mineral 500ml',
      sku: 'ALI-AG-015',
      description: 'Pack com 12 unidades.',
      category: 'Alimentos',
      quantity: 0,
      minStock: 15,
      unitCost: 18.9,
    },
    {
      name: 'Detergente neutro 5L',
      sku: 'LIM-DT-008',
      description: 'Uso geral para limpeza.',
      category: 'Limpeza',
      quantity: 8,
      minStock: 6,
      unitCost: 32,
    },
  ];

  for (const item of productsSeed) {
    const categoryId = byName.get(item.category)!;
    const product = await prisma.product.upsert({
      where: { sku: item.sku },
      update: {
        name: item.name,
        description: item.description,
        categoryId,
        quantity: item.quantity,
        minStock: item.minStock,
        unitCost: item.unitCost,
        status: ProductStatus.ACTIVE,
      },
      create: {
        name: item.name,
        sku: item.sku,
        description: item.description,
        categoryId,
        quantity: 0,
        minStock: item.minStock,
        unitCost: item.unitCost,
        status: ProductStatus.ACTIVE,
      },
    });

    if (item.quantity > 0) {
      const existingMovement = await prisma.stockMovement.findFirst({
        where: { productId: product.id, reason: 'Seed: estoque inicial' },
      });
      if (!existingMovement) {
        await prisma.$transaction(async (tx) => {
          await tx.product.update({
            where: { id: product.id },
            data: { quantity: item.quantity, stockVersion: { increment: 1 } },
          });
          await tx.stockMovement.create({
            data: {
              productId: product.id,
              type: MovementType.ENTRADA,
              quantity: item.quantity,
              balanceBefore: 0,
              balanceAfter: item.quantity,
              reason: 'Seed: estoque inicial',
              responsibleName: devUser.name,
              performedByUserId: devUser.id,
            },
          });
        });
      }
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });