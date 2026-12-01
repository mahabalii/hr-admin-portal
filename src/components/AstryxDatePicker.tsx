import { useEffect, useRef, useState } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { Calendar, type ISODateString } from "@astryxdesign/core/Calendar";

interface AstryxDatePickerProps {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  hasError?: boolean;
  disabled?: boolean;
  placement?: "bottom" | "top";
}

function AstryxDatePicker({
  value,
  onChange,
  min,
  max,
  placeholder = "Select date",
  hasError = false,
  disabled = false,
  placement = "bottom",
}: AstryxDatePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  const formatDisplayDate = (isoDate: string) => {
    if (!isoDate) return "";
    const parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  return (
    <div className="astryx-datepicker" ref={containerRef}>
      <button
        type="button"
        className={`astryx-datepicker-trigger ${
          !value ? "is-placeholder" : ""
        }`}
        aria-invalid={hasError}
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>{value ? formatDisplayDate(value) : placeholder}</span>
        <CalendarIcon size={16} />
      </button>

      {open && !disabled && (
        <div
          className={`astryx-datepicker-popover ${
            placement === "top" ? "open-top" : ""
          }`}
        >
          <Calendar
            mode="single"
            value={value ? (value as ISODateString) : undefined}
            min={min ? (min as ISODateString) : undefined}
            max={max ? (max as ISODateString) : undefined}
            focusDate={
              (value || min || max)
                ? ((value || min || max) as ISODateString)
                : undefined
            }
            onChange={(selected) => {
              onChange(selected ?? "");
              setOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
}

export default AstryxDatePicker;