import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { MOCK_PROPERTIES } from '@casafinder/shared';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // First try DB
    try {
      const property = await prisma.property.findUnique({
        where: { id },
        include: {
          favorites: true,
          priceHistory: {
            orderBy: { changedAt: 'desc' },
          },
        },
      });

      if (property) {
        return NextResponse.json({ property });
      }
    } catch {
      // DB not ready or not found, fallback to mock
    }

    // Fallback to MOCK_PROPERTIES
    const mockProp = MOCK_PROPERTIES.find((p) => p.id === id || p.externalId === id);

    if (mockProp) {
      return NextResponse.json({ property: mockProp });
    }

    return NextResponse.json(
      { error: 'Propiedad no encontrada' },
      { status: 404 }
    );
  } catch (error) {
    console.error('Error al obtener propiedad:', error);
    return NextResponse.json(
      { error: 'Error del servidor' },
      { status: 500 }
    );
  }
}
