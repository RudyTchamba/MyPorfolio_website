import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { useId, type ReactNode } from 'react';

type Id = string | number;

function Row({ id, label, children }: { id: Id; label: string; children: ReactNode }) {
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
    return (
        <li ref={setNodeRef} className={`sort-row ${isDragging ? 'dragging' : ''}`} style={{ transform: CSS.Translate.toString(transform), transition }}>
            <button type="button" className="grip" ref={setActivatorNodeRef} aria-label={`Reorder ${label}`} {...attributes} {...listeners}>
                <GripVertical size={16} aria-hidden="true" />
            </button>
            <div className="sort-content">{children}</div>
        </li>
    );
}

/** Drag to reorder, with the mouse, touch or the keyboard (space, arrows, space). */
export function SortableList<T>({ items, id, label, onReorder, children }: {
    items: T[];
    id: (item: T) => Id;
    label: (item: T) => string;
    onReorder: (items: T[]) => void;
    children: (item: T, index: number) => ReactNode;
}) {
    const key = useId();
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );
    return (
        <DndContext
            id={key}
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={({ active, over }) => {
                if (!over || active.id === over.id) return;
                const ids = items.map(id);
                onReorder(arrayMove(items, ids.indexOf(active.id), ids.indexOf(over.id)));
            }}
        >
            <SortableContext items={items.map(id)} strategy={verticalListSortingStrategy}>
                <ul className="sort-list">
                    {items.map((item, index) => (
                        <Row key={id(item)} id={id(item)} label={label(item)}>{children(item, index)}</Row>
                    ))}
                </ul>
            </SortableContext>
        </DndContext>
    );
}
