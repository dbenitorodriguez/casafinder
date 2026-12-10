'use client';

import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FileSpreadsheet, FileText, Loader2 } from 'lucide-react';

export default function ExportButtons() {
  const searchParams = useSearchParams();
  const [downloading, setDownloading] = useState<'excel' | 'pdf' | null>(null);

  const handleExport = async (type: 'excel' | 'pdf') => {
    if (downloading) return;
    setDownloading(type);

    try {
      const query = searchParams.toString();
      const endpoint = `/api/export/${type}${query ? `?${query}` : ''}`;

      const response = await fetch(endpoint);
      if (!response.ok) {
        throw new Error(`Error al exportar ${type.toUpperCase()}`);
      }

      const blob = await response.blob();
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = `casafinder-propiedades.${type === 'excel' ? 'xlsx' : 'pdf'}`;

      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^";]+)"?/);
        if (match && match[1]) {
          filename = match[1];
        }
      }

      // Trigger download in browser
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error(`Fallo en la descarga de ${type}:`, error);
      alert(`No se pudo descargar el archivo ${type.toUpperCase()}. Inténtelo de nuevo.`);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => handleExport('excel')}
        disabled={downloading !== null}
        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/30 bg-emerald-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-emerald-700 shadow-xs transition-colors hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-700"
        title="Descargar listado en formato Microsoft Excel"
      >
        {downloading === 'excel' ? (
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
        ) : (
          <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
        )}
        <span>📥 Exportar Excel</span>
      </button>

      <button
        type="button"
        onClick={() => handleExport('pdf')}
        disabled={downloading !== null}
        className="inline-flex items-center gap-1.5 rounded-lg border border-red-600/30 bg-red-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-red-700 shadow-xs transition-colors hover:bg-red-100 disabled:opacity-50 dark:bg-red-950/40 dark:text-red-300 dark:border-red-700"
        title="Descargar informe en formato PDF"
      >
        {downloading === 'pdf' ? (
          <Loader2 className="h-4 w-4 animate-spin text-red-600" />
        ) : (
          <FileText className="h-4 w-4 text-red-600 dark:text-red-400" />
        )}
        <span>📄 Exportar PDF</span>
      </button>
    </div>
  );
}
