import { useState, useRef } from 'react';
import { motion } from 'framer-motion';

export default function KanbanColumn({ title, opportunities }: { title: string, opportunities: any[] }) {
  const [isFreeMode, setIsFreeMode] = useState(false);
  const containerRef = useRef(null);
  const [highestZIndex, setHighestZIndex] = useState(10);

  const handleDoubleTap = () => {
    setIsFreeMode(!isFreeMode);
  };

  return (
    <div className="w-full max-w-sm flex flex-col h-[70vh]">
      <h3 className="text-lg font-semibold text-gray-900 mb-4 px-2">{title}</h3>

      <div
        ref={containerRef}
        onDoubleClick={handleDoubleTap}
        className={`
          flex-1 p-4 rounded-3xl transition-all duration-300 overflow-hidden
          ${isFreeMode
            ? 'bg-gray-100 border-2 border-dashed border-blue-400/50 relative'
            : 'bg-gray-50 flex flex-col gap-4 overflow-y-auto'
          }
        `}
      >
        {opportunities.map((opp) => (
          <motion.div
            key={opp.id}
            drag={isFreeMode}
            dragConstraints={containerRef}
            dragElastic={0}
            dragMomentum={false}
            onDragStart={() => setHighestZIndex(highestZIndex + 1)}
            whileDrag={{ scale: 1.05, zIndex: highestZIndex }}
            className={`
              bg-white p-4 rounded-2xl shadow-sm border border-gray-100 cursor-grab active:cursor-grabbing select-none
              ${isFreeMode ? 'absolute w-64' : 'relative w-full'}
            `}
            style={{ zIndex: isFreeMode ? 1 : 'auto' }}
          >
            <h4 className="font-bold text-gray-900 text-lg">{opp.clientName}</h4>
            <div className="text-gray-500 text-sm mt-1">
              {opp.services ? opp.services.join(', ') : 'Servicio básico'}
            </div>
            <div className="mt-3 text-right font-semibold text-gray-900">
              ${opp.totalAmount}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
