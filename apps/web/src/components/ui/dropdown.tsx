import { Menu } from '@base-ui/react/menu';
import { Check, type LucideIcon } from 'lucide-react';
import type { ReactElement } from 'react';

interface DropdownOption<Value> {
  value: Value;
  label: string;
  hint?: string;
  Icon?: LucideIcon;
}

interface DropdownProps<Value> {
  label: string;
  value: Value;
  options: readonly DropdownOption<Value>[];
  onChange: (value: Value) => void;
  trigger: ReactElement;
}

export function Dropdown<Value extends string | number>({
  label,
  value,
  options,
  onChange,
  trigger,
}: DropdownProps<Value>) {
  const selected = options.find((option) => option.value === value);

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        aria-label={`${label}: ${selected?.label}`}
        render={trigger}
      />
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={8} className="z-50">
          <Menu.Popup className="min-w-(--anchor-width) rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-closed:fill-mode-forwards">
            <Menu.RadioGroup
              aria-label={label}
              value={value}
              onValueChange={onChange}
            >
              {options.map(({ value, label, hint, Icon }) => (
                <Menu.RadioItem
                  key={value}
                  value={value}
                  closeOnClick
                  className="type-label flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 whitespace-nowrap tabular-nums outline-none select-none data-checked:text-primary data-highlighted:bg-accent"
                >
                  {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
                  <span className="flex-1">
                    {label}
                    {hint && <span className="type-caption block">{hint}</span>}
                  </span>
                  <Menu.RadioItemIndicator
                    keepMounted
                    className="data-unchecked:invisible"
                  >
                    <Check className="size-4" aria-hidden />
                  </Menu.RadioItemIndicator>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
