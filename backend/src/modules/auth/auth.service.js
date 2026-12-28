import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { getJwtExpiresIn, getJwtSecret } from '../../lib/env.js';
import { conflict, unauthorized } from '../../lib/errors.js';

const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
};

export function signAccessToken(user) {
  return jwt.sign({ role: user.role }, getJwtSecret(), {
    subject: String(user.id),
    expiresIn: getJwtExpiresIn(),
  });
}

export async function registerUser(prisma, { name, email, password }) {
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw conflict('Já existe uma conta registada com este endereço de email.');
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  // O servidor decide sempre o papel no registo: ninguém se regista como auditor.
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: 'CONTRIBUTOR',
    },
    select: PUBLIC_USER_SELECT,
  });

  const token = signAccessToken(user);
  return { token, user };
}

export async function loginUser(prisma, { email, password }) {
  const userRecord = await prisma.user.findUnique({
    where: { email },
    select: {
      ...PUBLIC_USER_SELECT,
      passwordHash: true,
    },
  });

  if (!userRecord) {
    throw unauthorized('Credenciais inválidas.');
  }

  const validPassword = await argon2.verify(userRecord.passwordHash, password);
  if (!validPassword) {
    throw unauthorized('Credenciais inválidas.');
  }

  const user = {
    id: userRecord.id,
    email: userRecord.email,
    name: userRecord.name,
    role: userRecord.role,
  };

  const token = signAccessToken(user);
  return { token, user };
}

export async function getCurrentUser(prisma, userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: PUBLIC_USER_SELECT,
  });

  if (!user) {
    throw unauthorized('A conta associada à sessão já não existe.');
  }

  return { user };
}
