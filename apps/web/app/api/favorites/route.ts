import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { FavoriteLevel } from '@casafinder/shared';

const DEFAULT_USER_ID = 'default-user';

// GET: List user's favorites
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || DEFAULT_USER_ID;

    const favorites = await prisma.favorite.findMany({
      where: { userId },
      include: {
        property: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({ favorites });
  } catch (error) {
    console.error('Error al listar favoritos:', error);
    return NextResponse.json(
      { error: 'Error al obtener favoritos', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

// POST: Create/update favorite (propertyId, level, notes)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { propertyId, level, notes } = body;
    const userId = body.userId || DEFAULT_USER_ID;

    if (!propertyId || !level) {
      return NextResponse.json(
        { error: 'Los campos propertyId y level son obligatorios' },
        { status: 400 }
      );
    }

    // Validate level against FavoriteLevel enum
    const validLevels = Object.values(FavoriteLevel);
    if (!validLevels.includes(level as FavoriteLevel)) {
      return NextResponse.json(
        { error: `Nivel de favorito no válido. Permitidos: ${validLevels.join(', ')}` },
        { status: 400 }
      );
    }

    const favorite = await prisma.favorite.upsert({
      where: {
        propertyId_userId: {
          propertyId,
          userId,
        },
      },
      update: {
        level,
        notes: notes !== undefined ? notes : undefined,
      },
      create: {
        propertyId,
        userId,
        level,
        notes: notes || null,
      },
      include: {
        property: true,
      },
    });

    return NextResponse.json({ success: true, favorite });
  } catch (error) {
    console.error('Error al guardar favorito:', error);
    return NextResponse.json(
      { error: 'Error al guardar favorito', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

// DELETE: Remove favorite (propertyId)
export async function DELETE(request: NextRequest) {
  try {
    let propertyId: string | null = null;
    let userId: string = DEFAULT_USER_ID;

    // Check query params first
    const { searchParams } = new URL(request.url);
    propertyId = searchParams.get('propertyId');
    if (searchParams.get('userId')) {
      userId = searchParams.get('userId')!;
    }

    // If not in query params, try json body
    if (!propertyId) {
      try {
        const body = await request.json();
        propertyId = body.propertyId;
        if (body.userId) userId = body.userId;
      } catch {
        // Body was empty or not json, which is okay if query param was expected
      }
    }

    if (!propertyId) {
      return NextResponse.json(
        { error: 'El campo propertyId es obligatorio' },
        { status: 400 }
      );
    }

    await prisma.favorite.deleteMany({
      where: {
        propertyId,
        userId,
      },
    });

    return NextResponse.json({ success: true, message: 'Favorito eliminado correctamente' });
  } catch (error) {
    console.error('Error al eliminar favorito:', error);
    return NextResponse.json(
      { error: 'Error al eliminar favorito', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
