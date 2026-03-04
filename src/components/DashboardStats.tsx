"use client";
import React from 'react';
export default function DashboardStats({ boardData }: { boardData: any }) {
  const getColumnTotal = (colId: string) => boardData.cardState[colId].reduce((tot: number, id: string) => tot + (boardData.cards[id]?.amount || 0), 0);
  const stats = [
    { id: 1, label: 'Oportunidades Abiertas', value: `$${(getColumnTotal('NUEVA') + getColumnTotal('SEGUIMIENTO')).toLocaleString()}`, subtitle: 'Nueva + Seguimiento', color: 'text-[#007AFF]' },
    { id: 4, label: 'Siguiendo Ahora', value: `$${getColumnTotal('SEGUIMIENTO').toLocaleString()}`, subtitle: `${boardData.cardState['SEGUIMIENTO'].length} en curso`, color: 'text-[#FF9500]' },
    { id: 2, label: 'Cerrado este mes', value: `$${getColumnTotal('CERRADA').toLocaleString()}`, subtitle: `${boardData.cardState['CERRADA'].length} completados`, color: 'text-[#34C759]' },
    { id: 3, label: 'Perdido este mes', value: `$${getColumnTotal('PERDIDA').toLocaleString()}`, subtitle: `${boardData.cardState['PERDIDA'].length} descartados`, color: 'text-[#FF3B30]' },
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
      {stats.map((s) => (
        <div key={s.id} className="bg-white rounded-[24px] p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)] border border-gray-100 flex flex-col justify-center">
          <span className="text-[15px] font-medium text-[#86868B] mb-1">{s.label}</span>
          <span className={`text-[40px] font-bold tracking-tight leading-none mb-2 ${s.color}`}>{s.value}</span>
          <span className="text-[13px] text-[#86868B] font-medium">{s.subtitle}</span>
        </div>
      ))}
    </div>
  );
}
