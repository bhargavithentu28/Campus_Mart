import React from 'react';
import { MapPin } from 'lucide-react';

export function CampusHeatmapWidget() {
  const pickupPoints = [
    'Central Library Courtyard',
    'Hostel Quadrangle',
    'Main Gate Security Desk',
    'Department Canteen Porch'
  ];

  return (
    <div className="surface-panel rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
      <div className="flex items-center gap-2">
        <MapPin className="w-4 h-4 text-[#D4FF00]" />
        <span className="font-display font-bold text-[#FAFAF9]">Recommended On-Campus Handoff Spots:</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {pickupPoints.map((spot, idx) => (
          <span
            key={idx}
            className="px-2.5 py-1 rounded bg-[#1C1E26] border border-[#262934] text-[#8E95A5] text-[11px]"
          >
            {spot}
          </span>
        ))}
      </div>
    </div>
  );
}
