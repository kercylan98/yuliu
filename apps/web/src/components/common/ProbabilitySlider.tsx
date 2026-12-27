interface ProbabilitySliderProps {
  value: number; // 0..100
  onChange: (next: number) => void;
  accent?: 'teal' | 'amber' | 'indigo';
  compact?: boolean;
  touch?: boolean;
  disabled?: boolean;
  showInput?: boolean;
}

const STOPS = [1, 10, 25, 50, 75, 95];

export function ProbabilitySlider({
  value,
  onChange,
  accent = 'teal',
  compact = false,
  touch = false,
  disabled = false,
  showInput = true,
}: ProbabilitySliderProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const fillColor =
    accent === 'amber'
      ? '#D97706'
      : accent === 'indigo'
        ? '#4F46E5'
        : '#0F766E';

  return (
    <div className={touch ? 'space-y-3' : 'space-y-1.5'}>
      <div className={`relative flex items-center gap-2 ${touch ? 'py-2' : ''}`}>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          disabled={disabled}
          value={clamped}
          onChange={(e) => onChange(Number(e.target.value))}
          className="prob-slider flex-1"
          style={{
            background: `linear-gradient(to right, ${fillColor} 0%, ${fillColor} ${clamped}%, rgba(161,161,170,0.22) ${clamped}%, rgba(161,161,170,0.22) 100%)`,
            height: touch ? '8px' : '6px',
            borderRadius: '9999px',
          }}
        />
        {showInput && !compact && (
          <div className="inline-flex shrink-0 items-center rounded-lg border border-zinc-200 bg-white px-1.5 py-0.5 tabular-nums dark:border-zinc-700 dark:bg-zinc-900">
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              disabled={disabled}
              value={clamped}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n)) onChange(Math.max(0, Math.min(100, Math.round(n))));
              }}
              aria-label="发生概率"
              className="w-11 bg-transparent text-right text-xs font-bold text-zinc-800 focus:outline-none dark:text-zinc-100"
            />
            <span className="text-[10px] font-semibold text-zinc-400">%</span>
          </div>
        )}
      </div>

      {!compact && (
        <div
          className={`flex items-center justify-between tabular-nums ${
            touch ? 'gap-1.5 text-xs' : 'text-[10px]'
          }`}
        >
          {STOPS.map((stop) => {
            const isNear = clamped === stop;
            return (
              <button
                key={stop}
                type="button"
                disabled={disabled}
                onClick={() => onChange(stop)}
                className={`btn-press font-medium ${
                  touch
                    ? 'flex-1 rounded-xl py-2.5 text-center'
                    : 'rounded px-1.5 py-0.5'
                } ${
                  isNear
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : touch
                      ? 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                      : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                }`}
              >
                {stop}%
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
