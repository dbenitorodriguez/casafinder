import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  MOCK_PROPERTIES,
  matchesAccessFilter,
  filterPropertyList,
} from '@casafinder/shared';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Query parameters
    const maxPrice = searchParams.get('maxPrice');
    const minRooms = searchParams.get('minRooms');
    const towns = searchParams.get('towns');
    const propertyTypes = searchParams.get('propertyTypes');
    const sources = searchParams.get('sources');
    const accessFilter = searchParams.get('accessFilter') || 'all';
    const circumstancesParam = searchParams.get('circumstances');
    const circumstancesList = circumstancesParam
      ? circumstancesParam.split(',').map((c) => c.trim().toUpperCase()).filter(Boolean)
      : [];
    const favoriteLevel = searchParams.get('favoriteLevel');
    const favoriteOnly = searchParams.get('favoriteOnly');
    const isActive = searchParams.get('isActive');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const pageSize = Math.max(1, parseInt(searchParams.get('pageSize') || '25', 10));
    const sortBy = searchParams.get('sortBy') || 'distance';
    const sortOrder = (searchParams.get('sortOrder') || 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc';

    // Parse maxPrice: 'none' or 'all' => unlimited; omitted => default 360000; numeric > 0 => custom cap
    const effectiveMaxPrice =
      maxPrice === 'none' || maxPrice === 'all'
        ? null
        : maxPrice && !isNaN(Number(maxPrice)) && Number(maxPrice) > 0
          ? parseFloat(maxPrice)
          : 360000;

    // Build Prisma where clause
    const where: Record<string, unknown> = {};

    if (effectiveMaxPrice !== null) {
      where.price = { lte: effectiveMaxPrice };
    }

    if (minRooms && !isNaN(Number(minRooms)) && Number(minRooms) > 0) {
      where.rooms = { gte: parseInt(minRooms, 10) };
    }

    if (towns) {
      const townList = towns.split(',').map((t) => t.trim()).filter(Boolean);
      if (townList.length > 0) {
        where.town = { in: townList };
      }
    }

    if (propertyTypes) {
      const typeList = propertyTypes.split(',').map((t) => t.trim()).filter(Boolean);
      if (typeList.length > 0) {
        where.propertyType = { in: typeList };
      }
    }

    if (sources) {
      const sourceList = sources.split(',').map((s) => s.trim()).filter(Boolean);
      if (sourceList.length > 0) {
        where.source = { in: sourceList };
      }
    }

    if (isActive !== null && isActive !== undefined) {
      where.isActive = isActive === 'true';
    }

    if (favoriteLevel) {
      where.favorites = {
        some: {
          level: favoriteLevel,
        },
      };
    } else if (favoriteOnly === 'true') {
      where.favorites = {
        some: {},
      };
    }

    // Build orderBy
    let orderBy: Array<Record<string, 'asc' | 'desc'>> = [
      { distanceToRef: 'asc' },
      { price: 'asc' },
    ];

    if (sortBy === 'price') {
      orderBy = [{ price: sortOrder }, { distanceToRef: 'asc' }];
    } else if (sortBy === 'distance') {
      orderBy = [{ distanceToRef: sortOrder }, { price: 'asc' }];
    } else if (sortBy === 'firstSeenAt') {
      orderBy = [{ firstSeenAt: sortOrder }];
    }

    const needsAccessPostFilter = accessFilter === 'clean' || accessFilter === 'restricted' || circumstancesList.length > 0;

    if (needsAccessPostFilter) {
      const allMatching = await prisma.property.findMany({
        where,
        orderBy,
        include: {
          favorites: true,
        },
      });
      if (allMatching.length > 0) {
        const filtered = allMatching.filter((p) =>
          matchesAccessFilter(p, accessFilter, circumstancesList)
        );
        const total = filtered.length;
        const totalPages = Math.ceil(total / pageSize) || 1;
        const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
        return NextResponse.json({
          properties: paginated,
          total,
          page,
          pageSize,
          totalPages,
        });
      }
    } else {
      // Query DB directly when no circumstance filter is active
      const [properties, total] = await Promise.all([
        prisma.property.findMany({
          where,
          orderBy,
          skip: (page - 1) * pageSize,
          take: pageSize,
          include: {
            favorites: true,
          },
        }),
        prisma.property.count({ where }),
      ]);

      if (total > 0) {
        const totalPages = Math.ceil(total / pageSize) || 1;
        return NextResponse.json({
          properties,
          total,
          page,
          pageSize,
          totalPages,
        });
      }
    }

    // Fallback to MOCK_PROPERTIES if database is empty or not seeded
    return getMockFilteredResponse(request);
  } catch (error) {
    console.warn('Base de datos no disponible o sin migrar. Usando datos de prueba locales (mock data).');
    return getMockFilteredResponse(request);
  }
}

function getMockFilteredResponse(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const maxPriceParam = searchParams.get('maxPrice');
  const maxPrice =
    maxPriceParam === 'none' || maxPriceParam === 'all'
      ? null
      : maxPriceParam && !isNaN(Number(maxPriceParam)) && Number(maxPriceParam) > 0
        ? Number(maxPriceParam)
        : 360000;
  const minRooms = Number(searchParams.get('minRooms')) || 0;
  const towns = searchParams.get('towns')?.split(',').map((t) => t.trim()).filter(Boolean);
  const propertyTypes = searchParams.get('propertyTypes')?.split(',').map((t) => t.trim()).filter(Boolean);
  const sources = searchParams.get('sources')?.split(',').map((s) => s.trim()).filter(Boolean);
  const accessFilter = searchParams.get('accessFilter') || 'all';
  const circumstances = searchParams.get('circumstances')?.split(',').map((c) => c.trim().toUpperCase()).filter(Boolean);
  const favoriteOnly = searchParams.get('favoriteOnly');
  const favoriteLevel = searchParams.get('favoriteLevel');
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const pageSize = Math.max(1, parseInt(searchParams.get('pageSize') || '25', 10));
  const sortBy = searchParams.get('sortBy') || 'distance';
  const sortOrder = (searchParams.get('sortOrder') || 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc';

  // In mock fallback (no DB), no favorites are persisted yet
  if (favoriteOnly === 'true' || favoriteLevel) {
    return NextResponse.json({
      properties: [],
      total: 0,
      page,
      pageSize,
      totalPages: 1,
      isMockFallback: true,
    });
  }

  const filtered = filterPropertyList(MOCK_PROPERTIES, {
    maxPrice,
    minRooms,
    towns,
    propertyTypes,
    sources,
    accessFilter,
    circumstances,
  });

  filtered.sort((a, b) => {
    if (sortBy === 'price') {
      return sortOrder === 'desc' ? b.price - a.price : a.price - b.price;
    }
    if (sortBy === 'distanceGetafe') {
      const distA = a.distanceToGetafe ?? 999;
      const distB = b.distanceToGetafe ?? 999;
      return sortOrder === 'desc' ? distB - distA : distA - distB;
    }
    const distA = a.distanceToRef ?? 999;
    const distB = b.distanceToRef ?? 999;
    if (sortOrder === 'desc') {
      return distB - distA;
    }
    return distA - distB;
  });

  const total = filtered.length;
  const totalPages = Math.ceil(total / pageSize) || 1;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return NextResponse.json({
    properties: paginated,
    total,
    page,
    pageSize,
    totalPages,
    isMockFallback: true,
  });
}
