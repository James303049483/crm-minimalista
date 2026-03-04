"use client";

import React, { useEffect, useState, useRef } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { motion, AnimatePresence } from 'framer-motion';

// ==========================================
// 1. COMPONENTE VISUAL PURO (Ligero y optimizado)
// ==========================================
function CardVisual({ card, isAlerting, isDragging, isFreeMode = false, isSelected = false, onToggleSelect, onTouchStartCard }: any) {
  return (
    <div
      onTouchStart={(e) => {
        if (onTouchStartCard) onTouchStartCard(e);
      }}
      className={`
        relative bg-white rounded-2xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] 
        transition-all duration-300 ease-[cubic-bezier(0.2,1,0.2,1)] 
        overflow-hidden transform-gpu select-none
        ${isFreeMode ? 'shadow-[0_12px_32px_rgba(0,0,0,0.1)]' : 'hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)]'}
        ${isDragging ? 'scale-[1.05] shadow-2xl z-50' : 'scale-100'}
        ${isSelected ? 'ring-2 ring-[#007AFF] bg-[#007AFF]/5 border-[#007AFF]/30' : 'border-gray-100'}
      `}
    >
      {onToggleSelect && !isFreeMode && (
        <button
          onClick={(e) => { e.stopPropagation(); onToggleSelect(e); }}
          className={`absolute top-4 right-4 z-20 w-[22px] h-[22px] rounded-full border-[1.5px] flex items-center justify-center transition-colors shadow-sm
           ${isSelected ? 'bg-[#007AFF] border-[#007AFF] text-white' : 'bg-white border-gray-300'}`}
        >
          {isSelected && <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>}
        </button>
      )}
      <AnimatePresence>
        {isAlerting && (
          <motion.div className="absolute inset-0 z-0 pointer-events-none overflow-hidden" style={{ filter: "url(#advanced-ocean-filter)" }}>
            <motion.div initial={{ y: "100%" }} animate={{ y: "0%" }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.1 }} className="absolute inset-0 w-full h-full">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full opacity-60">
                <defs>
                  <linearGradient id={`ocean-grad-${card.id}`} x1="0%" y1="100%" x2="0%" y2="0%">
                    <stop offset="0%" stopColor="#FF9500" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#FFCC00" stopOpacity="0.4" />
                  </linearGradient>
                </defs>
                <motion.path fill={`url(#ocean-grad-${card.id})`} initial={{ d: "M0,20 Q25,15 50,20 T100,20 L100,100 L0,100 Z" }} animate={{ d: ["M0,22 Q25,18 50,22 T100,22 L100,100 L0,100 Z", "M0,20 Q20,25 45,20 T100,18 L100,100 L0,100 Z", "M0,18 Q30,15 55,18 T100,20 L100,100 L0,100 Z", "M0,22 Q25,18 50,22 T100,22 L100,100 L0,100 Z"] }} transition={{ duration: 20, repeat: Infinity, ease: "linear", times: [0, 0.33, 0.66, 1] }} />
              </svg>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 pointer-events-none">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2">
            <AnimatePresence>
              {isAlerting && (
                <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={{ type: "spring", damping: 15, stiffness: 200 }}>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 text-[#FF9500] drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"><path fillRule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003ZM12 8.25a.75.75 0 0 1 .75.75v3.75a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75Zm0 8.25a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z" clipRule="evenodd" /></svg>
                </motion.div>
              )}
            </AnimatePresence>
            <h3 className="font-semibold text-[17px] text-[#1D1D1F] tracking-tight">{card.client}</h3>
          </div>
        </div>
        <p className={`text-[13px] mt-1 mb-4 leading-relaxed transition-colors duration-500 ${isAlerting ? 'text-[#1D1D1F] [text-shadow:_0_1px_2px_rgba(255,255,255,0.7)]' : 'text-[#86868B]'}`}>{card.services}</p>
        <div className={`flex justify-end border-t pt-3 transition-colors duration-500 ${isAlerting ? 'border-[#FF9500]/30' : 'border-gray-50'}`}>
          <span className={`font-bold text-[17px] text-[#1D1D1F] transition-colors duration-500 ${isAlerting ? '[text-shadow:_0_1px_2px_rgba(255,255,255,0.7)]' : ''}`}>${card.amount.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 2. MODO GRAVEDAD CERO (Sandbox con Inercia)
// ==========================================
function FreeModeSandbox({ cards, columnId, initialPositions }: any) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zIndexMap, setZIndexMap] = useState<Record<string, number>>({});
  const [maxZ, setMaxZ] = useState(50);

  const bringToFront = (id: string) => { setMaxZ(prev => prev + 1); setZIndexMap(prev => ({ ...prev, [id]: maxZ + 1 })); };

  return (
    <motion.div ref={containerRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="absolute inset-0 z-20 rounded-3xl bg-white/30 backdrop-blur-[2px] ring-4 ring-[#007AFF]/30 select-none touch-none" style={{ backgroundImage: 'radial-gradient(#007AFF20 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
      {cards.map((card: any, index: number) => {
        const isAlerting = columnId === 'SEGUIMIENTO' && card.enteredSeguimientoAt && (Date.now() - card.enteredSeguimientoAt > 10000);
        const startY = initialPositions[card.id] ?? (index * 130 + 12);
        return (
          <motion.div
            key={`free-${card.id}`} id={`free-card-${card.id}`}
            drag
            dragConstraints={containerRef}

            // 🔥 FÍSICA ESPACIAL MEJORADA 🔥
            dragElastic={0.6} // Rebote más elástico contra las paredes
            dragMomentum={true} // Permite "lanzar" la tarjeta
            dragTransition={{
              power: 1.5,           // Multiplica la fuerza con la que deslizas el dedo
              timeConstant: 1800,   // Reduce la fricción al mínimo (flota mucho más tiempo a la deriva)
              bounceStiffness: 100, // Rebote muy suave y acolchado
              bounceDamping: 10
            }}

            onPointerDown={() => bringToFront(card.id)}
            style={{ position: 'absolute', top: startY, left: 12, width: 'calc(100% - 24px)', zIndex: zIndexMap[card.id] || (index + 1) }}
            whileDrag={{ scale: 1.05, rotate: Math.random() * 6 - 3, cursor: "grabbing" }}
            className="cursor-grab"
          >
            <CardVisual card={card} isAlerting={isAlerting} isFreeMode={true} />
          </motion.div>
        );
      })}
    </motion.div>
  );
}

// ==========================================
// 3. TARJETA ESTÁNDAR
// ==========================================
function KanbanCard({ card, index, onEditCard, columnId, isSelected, onToggleSelect, onTouchStartCard }: any) {
  const [isAlerting, setIsAlerting] = useState(false);
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (columnId === 'SEGUIMIENTO' && card.enteredSeguimientoAt) {
      const checkAlertTime = () => setIsAlerting((Date.now() - card.enteredSeguimientoAt) > 10000);
      checkAlertTime(); interval = setInterval(checkAlertTime, 1000);
    } else setIsAlerting(false);
    return () => clearInterval(interval);
  }, [columnId, card.enteredSeguimientoAt]);

  const getStyle = (style: any, snapshot: any) => {
    if (!snapshot.isDropAnimating) return style;
    // Hacemos que la animación de "caída" hacia la nueva columna sea suave y fluida
    return { ...style, transitionDuration: `0.35s`, transitionTimingFunction: `cubic-bezier(0.2, 1, 0.2, 1)` };
  };

  return (
    <Draggable draggableId={card.id} index={index}>
      {(provided, snapshot) => {
        const isFloating = snapshot.isDragging && !snapshot.isDropAnimating;
        return (
          <div id={`card-${card.id}`} ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} style={getStyle(provided.draggableProps.style, snapshot)} className="pb-3 z-10 relative">
            <div onClick={(e) => {
              // Prevent opening the edit modal if the card is part of a multi-selection or recently touched
              if (isSelected || (e.nativeEvent as any)._isMultiTouchGesture) return;
              onEditCard(card.id);
            }}>
              <CardVisual card={card} isAlerting={isAlerting} isDragging={isFloating} isFreeMode={false} isSelected={isSelected} onToggleSelect={onToggleSelect} onTouchStartCard={onTouchStartCard} />
            </div>
          </div>
        );
      }}
    </Draggable>
  );
}

// ==========================================
// 4. TABLERO PRINCIPAL
// ==========================================
export default function KanbanBoard({ boardData, setBoardData, onEditCard, onCardMove }: { boardData: any, setBoardData: any, onEditCard: (id: string) => void, onCardMove?: (id: string, newStatus: string) => void }) {
  const [activeFreeModeCol, setActiveFreeModeCol] = useState<string | null>(null);
  const [capturedPositions, setCapturedPositions] = useState<Record<string, number>>({});
  const pressTimer = useRef<NodeJS.Timeout | null>(null);

  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const toggleSelection = (id: string, e?: React.SyntheticEvent) => {
    if (e) e.stopPropagation();
    setSelectedCardIds(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };

  const lastTouchRef = useRef<{ id: string, time: number } | null>(null);
  const handleCardTouchStart = (id: string, e: React.TouchEvent) => {
    if (e.touches && e.touches.length > 1) {
      // Mark event so click handler knows to ignore it
      (e.nativeEvent as any)._isMultiTouchGesture = true;
      e.stopPropagation();
      setSelectedCardIds(prev => {
        const newSet = new Set(prev);
        newSet.add(id);
        if (lastTouchRef.current && (Date.now() - lastTouchRef.current.time < 1000)) {
          newSet.add(lastTouchRef.current.id);
        }
        return Array.from(newSet);
      });
    } else {
      lastTouchRef.current = { id, time: Date.now() };
    }
  };



  const activateFreeMode = (columnId: string) => {
    if (activeFreeModeCol === columnId) return;
    const parentContainer = document.getElementById(`col-content-${columnId}`);
    if (!parentContainer) return;
    const parentRect = parentContainer.getBoundingClientRect();
    const positions: Record<string, number> = {};

    boardData.cardState[columnId].forEach((cardId: string) => {
      const cardEl = document.getElementById(`card-${cardId}`);
      if (cardEl) positions[cardId] = cardEl.getBoundingClientRect().top - parentRect.top;
    });
    setCapturedPositions(positions); setActiveFreeModeCol(columnId);
  };

  const saveAndExit = () => {
    if (!activeFreeModeCol) return;
    const colCards = boardData.cardState[activeFreeModeCol];
    const sortedCardIds = [...colCards].sort((a, b) => {
      const elA = document.getElementById(`free-card-${a}`);
      const elB = document.getElementById(`free-card-${b}`);
      return (elA ? elA.getBoundingClientRect().y : 0) - (elB ? elB.getBoundingClientRect().y : 0);
    });
    setBoardData((prev: any) => ({ ...prev, cardState: { ...prev.cardState, [activeFreeModeCol]: sortedCardIds } }));
    setActiveFreeModeCol(null);
  };

  const handlePointerDown = (e: React.PointerEvent, columnId: string) => {
    if ((e.target as HTMLElement).getAttribute('data-bg') !== 'true') return;
    pressTimer.current = setTimeout(() => activateFreeMode(columnId), 500);
  };
  const handlePointerUp = () => { if (pressTimer.current) clearTimeout(pressTimer.current); };

  const onDragEnd = (result: any) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;

    const isMultiDrag = selectedCardIds.includes(draggableId) && selectedCardIds.length > 1;
    const itemsToMove = isMultiDrag ? selectedCardIds : [draggableId];

    const newCardState = JSON.parse(JSON.stringify(boardData.cardState));
    const updatedCards = { ...boardData.cards };

    // Extraer los items a mover de su origen
    itemsToMove.forEach(id => {
      let sourceCol = Object.keys(newCardState).find(col => newCardState[col].includes(id));
      if (sourceCol) {
        newCardState[sourceCol] = newCardState[sourceCol].filter((cId: string) => cId !== id);
      }

      if (destination.droppableId === 'SEGUIMIENTO' && sourceCol !== 'SEGUIMIENTO') {
        updatedCards[id] = { ...updatedCards[id], enteredSeguimientoAt: Date.now() };
      } else if (sourceCol === 'SEGUIMIENTO' && destination.droppableId !== 'SEGUIMIENTO') {
        updatedCards[id] = { ...updatedCards[id], enteredSeguimientoAt: null };
      }

      if (onCardMove && sourceCol && sourceCol !== destination.droppableId) {
        onCardMove(id, destination.droppableId);
      }
    });

    // Insertar en destino
    newCardState[destination.droppableId].splice(destination.index, 0, ...itemsToMove);

    setBoardData({ ...boardData, cards: updatedCards, cardState: newCardState });
    if (isMultiDrag) setSelectedCardIds([]);
  };

  const handleBulkMove = (destColId: string) => {
    const newCardState = JSON.parse(JSON.stringify(boardData.cardState));
    const updatedCards = { ...boardData.cards };

    selectedCardIds.forEach(id => {
      let sourceCol = Object.keys(newCardState).find(col => newCardState[col].includes(id));
      if (sourceCol) {
        newCardState[sourceCol] = newCardState[sourceCol].filter((cId: string) => cId !== id);
      }
      if (destColId === 'SEGUIMIENTO' && sourceCol !== 'SEGUIMIENTO') {
        updatedCards[id] = { ...updatedCards[id], enteredSeguimientoAt: Date.now() };
      } else if (sourceCol === 'SEGUIMIENTO' && destColId !== 'SEGUIMIENTO') {
        updatedCards[id] = { ...updatedCards[id], enteredSeguimientoAt: null };
      }
      if (onCardMove && sourceCol && sourceCol !== destColId) {
        onCardMove(id, destColId);
      }
    });

    // Insertar al inicio de la columna seleccionada
    newCardState[destColId] = [...selectedCardIds, ...newCardState[destColId]];

    setBoardData({ ...boardData, cards: updatedCards, cardState: newCardState });
    setSelectedCardIds([]);
  };

  return (
    <>
      {/* 🔥 FILTRO GLOBAL OPTIMIZADO PARA NO QUEMAR LA MAC 🔥 */}
      <svg width="0" height="0" className="fixed pointer-events-none">
        <defs>
          <filter id="advanced-ocean-filter">
            {/* Animación lenta y centralizada para que la placa de video descanse */}
            <feTurbulence type="fractalNoise" baseFrequency="0.01 0.03" numOctaves="1" seed="15" result="baseNoise">
              <animate attributeName="baseFrequency" dur="60s" values="0.01 0.03;0.015 0.035;0.01 0.03" repeatCount="infinity" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="baseNoise" scale="8" result="distortedLiquid" />
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="50" result="bubbleNoise">
              <animate attributeName="seed" dur="1s" values="50;150;50" repeatCount="infinity" calcMode="discrete" />
            </feTurbulence>
            <feColorMatrix in="bubbleNoise" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 -15 6" result="bubblesIsolated" />
            <feComponentTransfer in="bubblesIsolated" result="bubblesFinal"><feFuncA type="linear" slope="0.5" /></feComponentTransfer>
            <feComposite in="bubblesFinal" in2="distortedLiquid" operator="over" />
          </filter>
        </defs>
      </svg>

      <AnimatePresence>
        {activeFreeModeCol && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-30 bg-transparent" onClick={saveAndExit} />}
      </AnimatePresence>
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-6 overflow-x-auto pb-4 px-4 -mx-4 select-none relative z-10 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {boardData.columnOrder.map((columnId: string) => {
            const column = boardData.columns[columnId];
            const cards = boardData.cardState[columnId].map((cardId: string) => boardData.cards[cardId]);
            const isFreeMode = activeFreeModeCol === column.id;
            return (
              <div key={column.id} className={`flex-col flex min-w-[320px] w-[320px] ${isFreeMode ? 'relative z-40' : ''}`}>
                <div className="flex items-center gap-2 mb-4 px-2 shrink-0">
                  <div className={`w-2.5 h-2.5 rounded-full ${column.dot} shadow-sm`}></div>
                  <h2 className="font-semibold text-[#1D1D1F]">{column.title}</h2>
                  <span className="text-sm text-[#86868B] ml-auto font-medium">{cards.length}</span>
                </div>
                <div data-bg="true" onDoubleClick={(e) => { if ((e.target as HTMLElement).getAttribute('data-bg') === 'true') activateFreeMode(column.id); }} onPointerDown={(e) => handlePointerDown(e, column.id)} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp} className="flex-1 flex flex-col rounded-3xl relative">
                  <div id={`col-content-${column.id}`} className={`transition-opacity duration-300 ${isFreeMode ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                    <Droppable droppableId={column.id}>
                      {(provided, snapshot) => (
                        <div id={`scroll-col-${column.id}`} data-bg="true" ref={provided.innerRef} {...provided.droppableProps} className={`w-full rounded-3xl p-3 min-h-[800px] pb-[400px] transition-colors duration-500 ${column.color} ${snapshot.isDraggingOver ? 'bg-gray-200/60 ring-4 ring-white/50' : ''}`}>
                          {cards.map((card: any, index: number) => {
                            const isAlerting = column.id === 'SEGUIMIENTO' && card.enteredSeguimientoAt && (Date.now() - card.enteredSeguimientoAt > 10000);
                            return (
                              <KanbanCard
                                key={card.id}
                                card={card}
                                index={index}
                                onEditCard={onEditCard}
                                columnId={column.id}
                                isSelected={selectedCardIds.includes(card.id)}
                                onToggleSelect={(e: any) => toggleSelection(card.id, e)}
                                onTouchStartCard={(e: any) => handleCardTouchStart(card.id, e)}
                              />
                            );
                          })}
                          {provided.placeholder}
                        </div>
                      )}
                    </Droppable>
                  </div>
                  <AnimatePresence>{isFreeMode && <FreeModeSandbox columnId={column.id} cards={cards} initialPositions={capturedPositions} />}</AnimatePresence>
                </div>
              </div>
            );
          })}
        </div>
      </DragDropContext>
    </>
  );
}
