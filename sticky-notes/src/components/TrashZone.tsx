import { forwardRef } from "react";

interface TrashZoneProps {
  armed: boolean;
}

export const TrashZone = forwardRef<HTMLDivElement, TrashZoneProps>(function TrashZone({ armed }, ref) {
  return (
    <div ref={ref} className={armed ? "trash trash--armed" : "trash"} aria-live="polite">
      <span className="trash__icon" aria-hidden="true" />
      <span>{armed ? "Release to delete" : "Trash"}</span>
    </div>
  );
});
