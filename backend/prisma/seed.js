import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';
import dotenv from 'dotenv';

dotenv.config({ path: path.join(import.meta.dirname, '..', '..', '.env'), quiet: true });

const prisma = new PrismaClient();

async function main() {
  const password = process.env.SEED_PASSWORD;

  if (!password) {
    throw new Error('A variável SEED_PASSWORD não está definida no .env');
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  const users = [
    {
      name: 'Marta Reis',
      email: 'marta@proofchain.test',
      role: 'CONTRIBUTOR',
    },
    {
      name: 'Tiago Lopes',
      email: 'tiago@proofchain.test',
      role: 'CONTRIBUTOR',
    },
    {
      name: 'Helena Duarte',
      email: 'auditoria@proofchain.test',
      role: 'AUDITOR',
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        role: user.role,
        passwordHash,
      },
      create: {
        ...user,
        passwordHash,
      },
    });

    console.log(`Conta criada/atualizada: ${user.email}`);
  }

  console.log('Seed concluído com sucesso.');
}

main()
  .catch((error) => {
    console.error('Erro ao executar seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
