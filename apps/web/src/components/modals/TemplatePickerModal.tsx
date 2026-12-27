import { ArrowRight, Briefcase, Home, Laptop, Sparkles, TrendingUp, X } from 'lucide-react';
import { LIFE_TEMPLATES, type LifeTemplateMeta } from '@yuliu/shared';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';

interface TemplatePickerModalProps {
  onSelectTemplate: (templateId: LifeTemplateMeta['id']) => void;
  onClose: () => void;
}

const ACCENT_STYLES: Record<
  LifeTemplateMeta['accent'],
  { icon: typeof Briefcase; badge: string; ring: string; iconBg: string }
> = {
  teal: {
    icon: Briefcase,
    badge: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
    ring: 'hover:border-teal-300 dark:hover:border-teal-500/50',
    iconBg: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
  },
  violet: {
    icon: TrendingUp,
    badge: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
    ring: 'hover:border-violet-300 dark:hover:border-violet-500/50',
    iconBg: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  },
  amber: {
    icon: Home,
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    ring: 'hover:border-amber-300 dark:hover:border-amber-500/50',
    iconBg: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  },
  sky: {
    icon: Laptop,
    badge: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    ring: 'hover:border-sky-300 dark:hover:border-sky-500/50',
    iconBg: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  },
};

export function TemplateCardsGrid({
  onSelect,
  compact = false,
}: {
  onSelect: (templateId: LifeTemplateMeta['id']) => void;
  compact?: boolean;
}) {
  return (
    <div className={`grid gap-3 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2'}`}>
      {LIFE_TEMPLATES.map((tpl) => {
        const style = ACCENT_STYLES[tpl.accent];
        const Icon = style.icon;
        return (
          <button
            key={tpl.id}
            type="button"
            onClick={() => onSelect(tpl.id)}
            className={`group surface-card btn-press flex flex-col justify-between rounded-2xl border border-zinc-200/80 p-4 text-left transition-all duration-150 dark:border-zinc-800 ${style.ring}`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${style.iconBg}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${style.badge}`}>
                  {tpl.horizonLabel}
                </span>
              </div>
              <h3 className="mt-3 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                {tpl.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {tpl.subtitle}
              </p>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
              <div className="flex flex-wrap gap-1">
                {tpl.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-zinc-900 dark:group-hover:text-zinc-100" />
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function TemplatePickerModal({
  onSelectTemplate,
  onClose,
}: TemplatePickerModalProps) {
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel surface-elevated flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[88dvh] sm:max-w-[700px] sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  精选人生场景模板
                </h3>
                <p className="text-[11px] text-zinc-400">
                  一键创建可自由修改的独立账本，不会影响你现有的任何账本
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={requestClose}
              className="btn-icon rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="sheet-scroll flex-1 overflow-y-auto p-5">
          <TemplateCardsGrid
            onSelect={(id) => {
              onSelectTemplate(id);
              requestClose();
            }}
          />
        </div>
      </div>
    </div>
  );
}
