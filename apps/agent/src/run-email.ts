import dotenv from 'dotenv';
dotenv.config();

import { PrismaClient } from '@prisma/client';
import { EmailService, WeeklyReportData } from './services/email.service';
import { PropertyData } from '@casafinder/shared';

const prisma = new PrismaClient();
const emailService = new EmailService();

async function main() {
  console.log('=====================================================');
  console.log('📧 CASAFINDER - GENERACIÓN Y ENVÍO DEL INFORME SEMANAL');
  console.log(`Fecha: ${new Date().toISOString()}`);
  console.log('=====================================================\n');

  const recipientEmail = process.env.GMAIL_USER || 'dbenito.rodriguez@gmail.com';

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  // 1. Total active properties
  const totalActive = await prisma.property.count({
    where: { isActive: true },
  });

  // 2. Newly discovered properties in the last 7 days
  const newPropsRaw = await prisma.property.findMany({
    where: {
      isActive: true,
      firstSeenAt: { gte: sevenDaysAgo },
    },
    orderBy: [
      { distanceToRef: 'asc' },
      { price: 'asc' },
    ],
    take: 15,
  });

  // 3. Price drops in the last 7 days
  const priceChangesRaw = await prisma.priceChange.findMany({
    where: {
      changedAt: { gte: sevenDaysAgo },
    },
    include: {
      property: true,
    },
    orderBy: {
      changedAt: 'desc',
    },
    take: 10,
  });

  // 4. Favorites marked by the user
  const favoritesRaw = await prisma.favorite.findMany({
    include: {
      property: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  // 5. Top closest to Arroyomolinos with best price
  const topNearRaw = await prisma.property.findMany({
    where: {
      isActive: true,
      distanceToRef: { not: null },
    },
    orderBy: [
      { distanceToRef: 'asc' },
      { price: 'asc' },
    ],
    take: 10,
  });

  const mapProperty = (p: any): PropertyData => ({
    id: p.id,
    externalId: p.externalId,
    source: p.source,
    sourceUrl: p.sourceUrl,
    title: p.title,
    description: p.description,
    price: p.price,
    rooms: p.rooms,
    bathrooms: p.bathrooms,
    size: p.size,
    plotSize: p.plotSize,
    propertyType: p.propertyType,
    town: p.town,
    province: p.province,
    address: p.address,
    latitude: p.latitude,
    longitude: p.longitude,
    distanceToRef: p.distanceToRef,
    contact: p.contact,
    imageUrls: Array.isArray(p.imageUrls) ? p.imageUrls : [],
    cadastralRef: p.cadastralRef,
    yearBuilt: p.yearBuilt,
    bankDiscount: p.bankDiscount,
    auctionEndDate: p.auctionEndDate ? p.auctionEndDate.toISOString() : null,
    isActive: p.isActive,
    firstSeenAt: p.firstSeenAt.toISOString(),
    lastSeenAt: p.lastSeenAt.toISOString(),
  });

  const reportData: WeeklyReportData = {
    recipientEmail,
    totalActive,
    newProperties: newPropsRaw.map(mapProperty),
    priceDrops: priceChangesRaw.map((pc) => ({
      property: mapProperty(pc.property),
      oldPrice: pc.oldPrice,
      newPrice: pc.newPrice,
    })),
    favorites: favoritesRaw.map((f) => ({
      property: mapProperty(f.property),
      level: f.level,
      notes: f.notes,
    })),
    topNearArroyomolinos: topNearRaw.map(mapProperty),
  };

  console.log(`- Total activas: ${totalActive}`);
  console.log(`- Nuevas (últimos 7 días): ${reportData.newProperties.length}`);
  console.log(`- Bajadas de precio: ${reportData.priceDrops.length}`);
  console.log(`- Favoritos: ${reportData.favorites.length}`);

  const success = await emailService.sendWeeklyReport(reportData);
  if (success) {
    console.log('\n✅ Proceso de email semanal completado con éxito.');
  } else {
    console.error('\n❌ No se pudo enviar el email.');
  }
}

main()
  .catch((e) => {
    console.error('Error fatal al generar informe por email:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
