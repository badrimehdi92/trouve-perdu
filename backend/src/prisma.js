const { PrismaClient } = require('@prisma/client');

// connexion a la base mysql
const prisma = new PrismaClient();

module.exports = prisma;
