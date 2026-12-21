import { useEffect, useRef, useState } from 'react';

export interface Option<T extends string> {
  value: T;
  label: string;
  /** Listed, and cannot be chosen. */
  disabled?: boolean;
}

/**
 * One choice among a few, shown as the choice itself and opened into a list.
 * It is drawn by the app, in the type of the page, where the system's own list
 * would be in the system's.
 */
export function Dropdown<T extends string>({
  label,
  value,
  options,
  onChange,
  placeholder,
  stretch = false,
}: {
  /** What is being chosen, for a reader who cannot see the page. */
  label: string;
  /** The choice made, or null where `placeholder` stands for none. */
  value: T | null;
  options: Option<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  /** Takes the whole width of its row. */
  stretch?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const chosen = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => !root.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const show = () => {
    setAt(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const choose = (option: Option<T> | undefined) => {
    if (!option || option.disabled) return;
    setOpen(false);
    if (option.value !== value) onChange(option.value);
  };
  /** The next option that can be chosen, going up or down from the one marked. */
  const step = (by: number) => {
    for (let i = at + by; i >= 0 && i < options.length; i += by) if (!options[i]!.disabled) return setAt(i);
  };

  return (
    <div className={`dropdown${stretch ? ' stretch' : ''}`} ref={root}>
      <button
        type="button"
        className="select"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${chosen?.label ?? placeholder ?? ''}`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(event) => {
          if (event.key === 'Escape') return setOpen(false);
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          if (!open) return show();
          if (event.key === 'ArrowDown') step(1);
          else if (event.key === 'ArrowUp') step(-1);
          else choose(options[at]);
        }}
        onBlur={(event) => !root.current?.contains(event.relatedTarget) && setOpen(false)}
      >
        {chosen?.label ?? placeholder}
      </button>
      {open && (
        <ul className="dropdown-list" role="listbox" aria-label={label}>
          {options.map((option, i) => (
            <li
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              aria-disabled={option.disabled}
              className={`${i === at ? 'marked' : ''}${option.disabled ? ' unavailable' : ''}`}
              onPointerEnter={() => !option.disabled && setAt(i)}
              // The list closes on the press itself, before the button can lose its place.
              onPointerDown={(event) => {
                event.preventDefault();
                choose(option);
              }}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
