import { NextRequest, NextResponse } from 'next/server';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import prisma from '@/lib/prisma';
import {
  SOURCE_LABELS,
  FAVORITE_LABELS,
  formatPrice,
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
      console.warn('Export PDF: usando datos mock');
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

    // Create PDF in landscape A4
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    const now = new Date();
    const formattedDate = new Intl.DateTimeFormat('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(now);

    // Document Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(37, 99, 235); // Blue primary
    doc.text('CasaFinder - Informe de Propiedades', 14, 15);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139); // Slate-500
    doc.text(`Generado el: ${formattedDate} | Total propiedades: ${properties.length}`, 14, 22);

    // Table Data
    const tableHeaders = [
      ['Título', 'Población', 'Contacto', 'Precio', 'Habs.', 'Tamaño', 'Enlace', 'Fuente', 'Distancia', 'Favorito'],
    ];

    const tableData = properties.map((prop) => {
      const favLevel = prop.favorites?.[0]?.level;
      const favLabel = favLevel
        ? `${FAVORITE_LABELS[favLevel]?.icon || ''} ${FAVORITE_LABELS[favLevel]?.label || favLevel}`.trim()
        : '-';
      const sourceLabel = SOURCE_LABELS[prop.source] || prop.source;

      return [
        prop.title || '-',
        prop.town || '-',
        prop.contact || '-',
        formatPrice(prop.price),
        prop.rooms != null ? `${prop.rooms}` : '-',
        prop.size != null ? `${prop.size} m²` : '-',
        prop.sourceUrl || '-',
        sourceLabel,
        prop.distanceToRef != null ? `${prop.distanceToRef.toFixed(1)} km` : '-',
        favLabel,
      ];
    });

    // Render table
    autoTable(doc, {
      head: tableHeaders,
      body: tableData,
      startY: 26,
      theme: 'striped',
      headStyles: {
        fillColor: [37, 99, 235],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
        halign: 'center',
      },
      styles: {
        font: 'helvetica',
        fontSize: 7.5,
        cellPadding: 2,
        overflow: 'linebreak',
        valign: 'middle',
      },
      columnStyles: {
        0: { cellWidth: 55 }, // Título
        1: { cellWidth: 28 }, // Población
        2: { cellWidth: 24 }, // Contacto
        3: { cellWidth: 24, halign: 'right', fontStyle: 'bold' }, // Precio
        4: { cellWidth: 14, halign: 'center' }, // Habs
        5: { cellWidth: 18, halign: 'center' }, // Tamaño
        6: { cellWidth: 32 }, // Enlace
        7: { cellWidth: 24 }, // Fuente
        8: { cellWidth: 20, halign: 'center' }, // Distancia
        9: { cellWidth: 25, halign: 'center' }, // Favorito
      },
      didDrawPage: (data) => {
        // Footer page numbers
        const pageCount = (doc.internal as unknown as { getNumberOfPages: () => number }).getNumberOfPages();
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `Página ${data.pageNumber} de ${pageCount}`,
          doc.internal.pageSize.getWidth() - 30,
          doc.internal.pageSize.getHeight() - 10
        );
      },
    });

    const pdfArrayBuffer = doc.output('arraybuffer');
    const dateStr = now.toISOString().slice(0, 10);

    return new NextResponse(pdfArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="casafinder-informe-${dateStr}.pdf"`,
      },
    });
  } catch (error) {
    console.error('Error al generar PDF:', error);
    return NextResponse.json(
      { error: 'Error al exportar a PDF', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
