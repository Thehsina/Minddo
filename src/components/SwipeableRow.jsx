import { useRef, useState } from "react";
import { Check, Pencil, Trash2 } from "lucide-react";

/**
 * Lightweight mobile swipe row:
 * - Swipe right -> complete/toggle
 * - Swipe left  -> reveal edit & delete buttons (delete shows confirm step)
 * Safely ignores vertical scroll gestures so list scrolling stays silky smooth.
 */
export default function SwipeableRow({
  children,
  onComplete,
  onEdit,
  onDelete,
  completeLabel = "Done",
  isCompleted = false,
  className = "",
}) {
  const startXRef = useRef(null);
  const startYRef = useRef(null);
  const lockedDirRef = useRef(null); // "h" | "v" | null
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const MAX_LEFT = onEdit && onDelete ? -116 : onEdit || onDelete ? -64 : 0;
  const COMPLETE_THRESHOLD = 72;

  const handleTouchStart = (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    startXRef.current = e.touches[0].clientX;
    startYRef.current = e.touches[0].clientY;
    lockedDirRef.current = null;
    setIsDragging(true);
  };

  const handleTouchMove = (e) => {
    if (startXRef.current === null || !e.touches || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - startXRef.current;
    const dy = e.touches[0].clientY - startYRef.current;

    if (!lockedDirRef.current) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        lockedDirRef.current = "v";
        return;
      }
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
        lockedDirRef.current = "h";
      } else {
        return;
      }
    }

    if (lockedDirRef.current === "v") return;

    // Right swipe (complete)
    if (dx > 0 && onComplete) {
      setOffsetX(Math.min(96, dx * 0.85));
    } else if (dx < 0 && MAX_LEFT < 0) {
      setOffsetX(Math.max(MAX_LEFT - 18, dx));
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    if (lockedDirRef.current === "h") {
      if (offsetX >= COMPLETE_THRESHOLD && onComplete) {
        onComplete();
        setOffsetX(0);
      } else if (offsetX <= -48 && MAX_LEFT < 0) {
        setOffsetX(MAX_LEFT);
      } else {
        setOffsetX(0);
        setConfirmingDelete(false);
      }
    }
    startXRef.current = null;
    startYRef.current = null;
    lockedDirRef.current = null;
  };

  const closeActions = () => {
    setOffsetX(0);
    setConfirmingDelete(false);
  };

  return (
    <div className={`relative overflow-hidden rounded-xl ${className}`}>
      {/* Right-swipe complete background */}
      {onComplete && (
        <div
          className={`absolute inset-y-0 left-0 flex items-center gap-1.5 pl-4 text-xs font-bold text-white transition-opacity ${
            offsetX > 10 ? "opacity-100" : "opacity-0 pointer-events-none"
          } ${isCompleted ? "bg-slate-600" : "bg-emerald-600"}`}
          style={{ width: "50%" }}
          aria-hidden="true"
        >
          <Check className="h-4 w-4 stroke-[3]" />
          <span>{isCompleted ? "Undo" : completeLabel}</span>
        </div>
      )}

      {/* Left-swipe action buttons */}
      {(onEdit || onDelete) && (
        <div
          className={`absolute inset-y-0 right-0 flex items-center ${
            offsetX < -8 ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        >
          {onEdit && (
            <button
              type="button"
              onClick={() => {
                closeActions();
                onEdit();
              }}
              aria-label="Edit item"
              className="flex h-full w-14 flex-col items-center justify-center bg-indigo-600 text-[10px] font-bold text-white cursor-pointer"
            >
              <Pencil className="h-4 w-4 mb-0.5" />
              <span>Edit</span>
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => {
                if (!confirmingDelete) {
                  setConfirmingDelete(true);
                  return;
                }
                closeActions();
                onDelete();
              }}
              aria-label={confirmingDelete ? "Confirm delete item" : "Delete item"}
              className={`flex h-full w-14 flex-col items-center justify-center text-[10px] font-bold text-white cursor-pointer ${
                confirmingDelete ? "bg-rose-700" : "bg-rose-500"
              }`}
            >
              <Trash2 className="h-4 w-4 mb-0.5" />
              <span>{confirmingDelete ? "Sure?" : "Delete"}</span>
            </button>
          )}
        </div>
      )}

      {/* Sliding foreground content */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={{
          transform: `translate3d(${offsetX}px, 0, 0)`,
          transition: isDragging ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="relative z-10"
      >
        {children}
      </div>
    </div>
  );
}
