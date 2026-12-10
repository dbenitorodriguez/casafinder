'use client';

import React, { Suspense, useState } from 'react';
import PropertyTable from '../components/PropertyTable';
import { FavoriteLevel } from '@casafinder/shared';

export default function FavoritosPage() {
  const [selectedLevel, setSelectedLevel] = useState<string>('ALL');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-2">
            <span className="text-3xl">⭐</span>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Tus Casas Favoritas
            </h1>
          </div>
          <p className="text-slate-600">
            Propiedades clasificadas por tus niveles de interés: Me gusta (⭐), Me encanta (❤️) y Para ver (👁️).
          </p>
        </div>

        {/* Selector de nivel */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setSelectedLevel('ALL')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              selectedLevel === 'ALL'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            Todos los favoritos
          </button>
          <button
            onClick={() => setSelectedLevel(FavoriteLevel.ME_ENCANTA)}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center space-x-2 transition-all ${
              selectedLevel === FavoriteLevel.ME_ENCANTA
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <span>❤️</span>
            <span>Me encanta</span>
          </button>
          <button
            onClick={() => setSelectedLevel(FavoriteLevel.PARA_VER)}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center space-x-2 transition-all ${
              selectedLevel === FavoriteLevel.PARA_VER
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <span>👁️</span>
            <span>Para ver</span>
          </button>
          <button
            onClick={() => setSelectedLevel(FavoriteLevel.ME_GUSTA)}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center space-x-2 transition-all ${
              selectedLevel === FavoriteLevel.ME_GUSTA
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <span>⭐</span>
            <span>Me gusta</span>
          </button>
        </div>

        {/* Tabla filtrada por favoritos */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <Suspense fallback={<div className="p-8 text-center text-slate-500">Cargando favoritos...</div>}>
            <PropertyTable
              initialFavoriteOnly={true}
              filterFavoriteLevel={selectedLevel === 'ALL' ? undefined : (selectedLevel as FavoriteLevel)}
            />
          </Suspense>
        </div>
      </div>
  );
}
