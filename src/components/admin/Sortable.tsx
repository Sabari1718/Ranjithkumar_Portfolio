"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { useId, type CSSProperties, type ReactNode } from "react";

/** A list that can be put in order by dragging a handle, with a mouse, a finger or the keyboard (Space, arrows, Space). */
export function SortableList({ ids, onMove, grid, children }: { ids: string[]; onMove: (next: string[]) => void; grid?: boolean; children: ReactNode }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const end = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    onMove(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  };
  return (
    <DndContext id={useId()} sensors={sensors} collisionDetection={closestCenter} onDragEnd={end}>
      <SortableContext items={ids} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

/** `label` names the handle for screen readers. */
export function SortableItem({ id, label, className = "", children }: { id: string; label: string; className?: string; children: (handle: ReactNode) => ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style: CSSProperties = { transform: CSS.Translate.toString(transform), transition, zIndex: isDragging ? 5 : undefined };
  return (
    <li ref={setNodeRef} style={style} className={`${className} ${isDragging ? "relative shadow-[0_24px_50px_-18px_#000] ring-1 ring-accent" : ""}`}>
      {children(
        <button ref={setActivatorNodeRef} type="button" data-grab="" {...attributes} {...listeners} aria-label={`Move ${label}`} className="grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-snow active:cursor-grabbing">
          <GripVertical size={16} />
        </button>,
      )}
    </li>
  );
}
