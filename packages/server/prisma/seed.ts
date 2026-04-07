import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const defaultCategories = [
  // 지출
  { name: '식비', type: 'EXPENSE' as const, icon: '🍽️' },
  { name: '교통', type: 'EXPENSE' as const, icon: '🚌' },
  { name: '주거', type: 'EXPENSE' as const, icon: '🏠' },
  { name: '통신', type: 'EXPENSE' as const, icon: '📱' },
  { name: '의류', type: 'EXPENSE' as const, icon: '👕' },
  { name: '의료', type: 'EXPENSE' as const, icon: '🏥' },
  { name: '문화/여가', type: 'EXPENSE' as const, icon: '🎮' },
  { name: '교육', type: 'EXPENSE' as const, icon: '📚' },
  { name: '기타 지출', type: 'EXPENSE' as const, icon: '💸' },
  // 수입
  { name: '급여', type: 'INCOME' as const, icon: '💰' },
  { name: '부수입', type: 'INCOME' as const, icon: '💵' },
  { name: '용돈', type: 'INCOME' as const, icon: '🎁' },
  { name: '기타 수입', type: 'INCOME' as const, icon: '📈' },
];

async function main() {
  for (const cat of defaultCategories) {
    const existing = await prisma.category.findFirst({
      where: { name: cat.name, type: cat.type, isDefault: true, groupId: null },
    });
    if (!existing) {
      await prisma.category.create({
        data: { ...cat, isDefault: true, groupId: null },
      });
    }
  }
  console.log('Seed complete: default categories inserted');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
