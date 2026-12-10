import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import prisma from '@/lib/prisma';
import {
  SOURCE_LABELS,
  FAVORITE_LABELS,
  MOCK_PROPERTIES,
  matchesAccessFilter,
  filterPropertyList,
} from '@casafinder/shared';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Apply the same filter logic as properties route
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

    const effectiveMaxPrice =
      maxPrice === 'none' || maxPrice === 'all'
        ? null
        : maxPrice && !isNaN(Number(maxPrice)) && Number(maxPrice) > 0
          ? parseFloat(maxPrice)
          : 360000;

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

    let properties: any[] = [];
    try {
      const dbProps = await prisma.property.findMany({
        where,
        orderBy: [{ distanceToRef: 'asc' }, { price: 'asc' }],
        include: {
          favorites: true,
        },
      });
      properties = dbProps.filter((p) =>
        matchesAccessFilter(p, accessFilter, circumstancesList)
      );
    } catch {
      console.warn('Export Excel: usando datos mock');
    }

    if (properties.length === 0) {
      properties = filterPropertyList(MOCK_PROPERTIES as any[], {
        maxPrice: effectiveMaxPrice,
        minRooms: minRooms && !isNaN(Number(minRooms)) ? parseInt(minRooms, 10) : 0,
        towns: towns ? towns.split(',').map((t) => t.trim()).filter(Boolean) : undefined,
        propertyTypes: propertyTypes ? propertyTypes.split(',').map((t) => t.trim()).filter(Boolean) : undefined,
        sources: sources ? sources.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
        accessFilter,
        circumstances: circumstancesList,
      });
    }

    // Create Excel Workbook
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'CasaFinder';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet('CasaFinder - Propiedades', {
      views: [{ state: 'frozen', ySplit: 1 }],
    });

    // Setup Columns
    worksheet.columns = [
      { header: 'Título', key: 'title', width: 35 },
      { header: 'Población', key: 'town', width: 22 },
      { header: 'Contacto', key: 'contact', width: 18 },
      { header: 'Precio', key: 'price', width: 16 },
      { header: 'Habitaciones', key: 'rooms', width: 14 },
      { header: 'Tamaño (m²)', key: 'size', width: 14 },
      { header: 'Enlace', key: 'sourceUrl', width: 35 },
      { header: 'Fuente', key: 'source', width: 18 },
      { header: 'Distancia (km)', key: 'distanceToRef', width: 16 },
      { header: 'Favorito', key: 'favorite', width: 16 },
    ];

    // Style Header Row (Row 1)
    const headerRow = worksheet.getRow(1);
    headerRow.height = 28;
    headerRow.eachCell((cell) => {
      cell.font = {
        name: 'Segoe UI',
        bold: true,
        color: { argb: 'FFFFFFFF' },
        size: 11,
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF2563EB' }, // Primary Blue
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: 'center',
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF1D4ED8' } },
        bottom: { style: 'medium', color: { argb: 'FF1E40AF' } },
        left: { style: 'thin', color: { argb: 'FF1D4ED8' } },
        right: { style: 'thin', color: { argb: 'FF1D4ED8' } },
      };
    });

    // Add Data Rows
    properties.forEach((prop, index) => {
      const favLevel = prop.favorites?.[0]?.level;
      const favLabel = favLevel
        ? `${FAVORITE_LABELS[favLevel]?.icon || ''} ${FAVORITE_LABELS[favLevel]?.label || favLevel}`.trim()
        : '-';

      const sourceLabel = SOURCE_LABELS[prop.source] || prop.source;

      const row = worksheet.addRow({
        title: prop.title,
        town: prop.town,
        contact: prop.contact || '-',
        price: prop.price,
        rooms: prop.rooms ?? '-',
        size: prop.size ?? '-',
        sourceUrl: {
          text: 'Ver en portal',
          hyperlink: prop.sourceUrl,
        },
        source: sourceLabel,
        distanceToRef: prop.distanceToRef != null ? Number(prop.distanceToRef.toFixed(1)) : '-',
        favorite: favLabel,
      });

      row.height = 22;

      // Zebra striping
      const isEven = index % 2 === 0;
      row.eachCell((cell, colNumber) => {
        cell.font = { name: 'Segoe UI', size: 10 };
        cell.alignment = { vertical: 'middle' };
        if (isEven) {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF8FAFC' },
          };
        }
        cell.border = {
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        };

        // Align numbers and center codes
        if (colNumber === 4) {
          // Price column
          cell.numFmt = '#,##0 "€"';
          cell.alignment = { vertical: 'middle', horizontal: 'right' };
        } else if (colNumber === 5 || colNumber === 6 || colNumber === 9) {
          // Rooms, Size, Distance
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        } else if (colNumber === 7) {
          // Hyperlink
          cell.font = { name: 'Segoe UI', size: 10, color: { argb: 'FF2563EB' }, underline: true };
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        } else if (colNumber === 10) {
          // Favorite
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        }
      });
    });

    // Auto-fit column widths dynamically
    worksheet.columns.forEach((column) => {
      let maxLen = 0;
      column.eachCell?.({ includeEmpty: false }, (cell) => {
        let valStr = '';
        if (cell.value && typeof cell.value === 'object' && 'text' in cell.value) {
          valStr = String(cell.value.text);
        } else if (cell.value !== null && cell.value !== undefined) {
          valStr = String(cell.value);
        }
        if (valStr.length > maxLen) {
          maxLen = valStr.length;
        }
      });
      column.width = Math.min(Math.max(maxLen + 4, 12), 50);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const dateStr = new Date().toISOString().slice(0, 10);

    return new NextResponse(buffer as ArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="casafinder-propiedades-${dateStr}.xlsx"`,
      },
    });
  } catch (error) {
    console.error('Error al generar Excel:', error);
    return NextResponse.json(
      { error: 'Error al exportar a Excel', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
