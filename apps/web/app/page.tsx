import React, { Suspense } from 'react';
import FilterBar from './components/FilterBar';
import PropertyTable from './components/PropertyTable';
import ExportButtons from './components/ExportButtons';
import { Home } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="container mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-sky-700 p-6 sm:p-10 text-white shadow-lg">
        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs sm:text-sm font-medium backdrop-blur-sm">
              <Home className="h-3.5 w-3.5" />
              <span>Buscador Inmobiliario Inteligente</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
              CasaFinder
            </h1>
            <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
              Encuentra pisos, casas y chalets cerca de <strong>Arroyomolinos</strong>, <strong>Getafe</strong> y poblaciones colindantes dentro de un radio de 25 km, con enlace directo al anuncio original.
            </p>
          </div>

          {/* Export Buttons in Hero */}
          <div className="rounded-xl bg-white/10 p-3 backdrop-blur-md border border-white/20 self-start md:self-auto">
            <span className="block text-xs font-semibold uppercase tracking-wider text-blue-200 mb-2">
              Descargar Datos
            </span>
            <Suspense fallback={<div className="h-9 w-48 rounded bg-white/20 animate-pulse" />}>
              <ExportButtons />
            </Suspense>
          </div>
        </div>

        {/* Decorative background circle */}
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
      </section>

      {/* Filter Section */}
      <section aria-labelledby="filtros-heading">
        <h2 id="filtros-heading" className="sr-only">
          Filtros de búsqueda
        </h2>
        <Suspense
          fallback={
            <div className="h-44 w-full animate-pulse rounded-xl bg-muted/60" />
          }
        >
          <FilterBar />
        </Suspense>
      </section>

      {/* Properties Table Section */}
      <section aria-labelledby="resultados-heading">
        <h2 id="resultados-heading" className="sr-only">
          Listado de propiedades encontradas
        </h2>
        <Suspense
          fallback={
            <div className="h-96 w-full animate-pulse rounded-xl bg-muted/60" />
          }
        >
          <PropertyTable />
        </Suspense>
      </section>
    </div>
  );
}
