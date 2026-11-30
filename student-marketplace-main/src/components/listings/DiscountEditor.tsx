import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { strings } from '../../i18n/strings';
import { formatPrice } from '../../utils/format';
import { almatyToday, formatShortDate, resolvePrice } from '../../utils/pricing';
import {
  DISCOUNT_MAX_DAY,
  DISCOUNT_MAX_PERCENT,
  DISCOUNT_MAX_STEPS,
  DISCOUNT_MIN_DAY,
  DiscountDraft,
  DiscountStepDraft,
  hasDiscountDraftErrors,
  planFromDiscountDraft,
  validateDiscountDraft,
} from '../../utils/validation';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';

interface DiscountEditorProps {
  value: DiscountDraft;
  onChange: (next: DiscountDraft) => void;
  basePrice: number;
}

export const DiscountEditor: React.FC<DiscountEditorProps> = ({ value, onChange, basePrice }) => {
  const errors = validateDiscountDraft(value);
  const hasErrors = hasDiscountDraftErrors(errors);

  const update = (patch: Partial<DiscountDraft>) => onChange({ ...value, ...patch });

  const changeMode = (mode: DiscountDraft['mode']) => {
    const next: DiscountDraft = { ...value, mode };
    if (mode === 'SCHEDULE' && next.steps.length === 0) {
      next.steps = [
        { dayOffset: '3', percent: '5' },
        { dayOffset: '6', percent: '10' },
      ];
    }
    if (mode === 'FREE_AFTER' && !next.freeAfterDays) {
      next.freeAfterDays = '7';
    }
    if (mode === 'NONE') {
      next.percent = '';
      next.steps = [];
      next.freeEnabled = false;
    }
    onChange(next);
  };

  const updateStep = (index: number, patch: Partial<DiscountStepDraft>) => {
    const steps = value.steps.map((step, i) => (i === index ? { ...step, ...patch } : step));
    update({ steps });
  };

  const addStep = () => {
    if (value.steps.length >= DISCOUNT_MAX_STEPS) return;
    const last = value.steps[value.steps.length - 1];
    const nextDay = last ? Math.min(DISCOUNT_MAX_DAY, Number(last.dayOffset) + 3 || 3) : 3;
    const nextPercent = last ? Math.min(DISCOUNT_MAX_PERCENT, Number(last.percent) + 5 || 5) : 5;
    update({
      steps: [...value.steps, { dayOffset: String(nextDay), percent: String(nextPercent) }],
    });
  };

  const removeStep = (index: number) => {
    update({ steps: value.steps.filter((_, i) => i !== index) });
  };

  const today = almatyToday();
  const plan = hasErrors || value.mode === 'NONE' ? null : planFromDiscountDraft(value);
  const preview =
    plan && basePrice >= 1
      ? resolvePrice(basePrice, { ...plan, startsOn: value.startsOn || today }, today)
      : null;

  const modeOptions = [
    { value: 'NONE', label: strings.discount.modes.NONE },
    { value: 'FIXED', label: strings.discount.modes.FIXED },
    { value: 'SCHEDULE', label: strings.discount.modes.SCHEDULE },
    { value: 'FREE_AFTER', label: strings.discount.modes.FREE_AFTER },
  ];

  const showFreeToggle = value.mode === 'FIXED' || value.mode === 'SCHEDULE';
  const showFreeDays = value.mode === 'FREE_AFTER' || (showFreeToggle && value.freeEnabled);

  return (
    <section className="rounded-2xl border border-ink-200 bg-chalk/50 p-4 sm:p-5 space-y-4">
      <div>
        <h2 className="font-display text-base font-bold text-ink-900">
          {strings.discount.title}
        </h2>
        <p className="text-xs text-ink-500 mt-0.5">{strings.discount.help}</p>
      </div>

      <Select
        label={strings.discount.modeLabel}
        options={modeOptions}
        value={value.mode}
        onChange={(e) => changeMode(e.target.value as DiscountDraft['mode'])}
      />

      {value.mode === 'FIXED' && (
        <Input
          label={strings.discount.percentLabel}
          type="number"
          min={1}
          max={DISCOUNT_MAX_PERCENT}
          step={1}
          inputMode="numeric"
          placeholder={strings.discount.percentPlaceholder}
          value={value.percent}
          onChange={(e) => update({ percent: e.target.value })}
          helperText={strings.discount.percentHelp}
          error={errors.percent}
        />
      )}

      {value.mode === 'SCHEDULE' && (
        <div className="space-y-2">
          <div>
            <p className="text-sm font-semibold text-ink-800">{strings.discount.stepsLabel}</p>
            <p className="text-xs text-ink-500 mt-0.5">{strings.discount.stepsHelp}</p>
          </div>

          <div className="space-y-2">
            {value.steps.map((step, index) => (
              <div key={index} className="flex items-end gap-2">
                <div className="w-24">
                  <Input
                    id={`discount-step-day-${index}`}
                    label={strings.discount.stepDay}
                    type="number"
                    min={DISCOUNT_MIN_DAY}
                    max={DISCOUNT_MAX_DAY}
                    step={1}
                    inputMode="numeric"
                    value={step.dayOffset}
                    onChange={(e) => updateStep(index, { dayOffset: e.target.value })}
                  />
                </div>
                <div className="w-28">
                  <Input
                    id={`discount-step-percent-${index}`}
                    label={strings.discount.stepPercent}
                    type="number"
                    min={1}
                    max={DISCOUNT_MAX_PERCENT}
                    step={1}
                    inputMode="numeric"
                    value={step.percent}
                    onChange={(e) => updateStep(index, { percent: e.target.value })}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeStep(index)}
                  className="mb-0.5 p-2.5 rounded-lg text-ink-400 hover:text-coral-600 hover:bg-coral-50 transition-colors"
                  aria-label={strings.discount.removeStep}
                  title={strings.discount.removeStep}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {errors.steps && (
            <p className="text-xs text-coral-600 font-medium">{errors.steps}</p>
          )}

          <button
            type="button"
            onClick={addStep}
            disabled={value.steps.length >= DISCOUNT_MAX_STEPS}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cobalt-700 hover:text-cobalt-800 disabled:text-ink-400 disabled:cursor-not-allowed transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            {strings.discount.addStep}
          </button>
        </div>
      )}

      {showFreeToggle && (
        <label className="flex items-center gap-2 text-sm font-medium text-ink-700 select-none">
          <input
            type="checkbox"
            checked={value.freeEnabled}
            onChange={(e) => update({ freeEnabled: e.target.checked })}
            className="h-4 w-4 rounded border-ink-300 text-cobalt-600 focus:ring-cobalt-500"
          />
          {strings.discount.freeToggle}
        </label>
      )}

      {showFreeDays && (
        <Input
          label={strings.discount.freeAfterLabel}
          type="number"
          min={DISCOUNT_MIN_DAY}
          max={DISCOUNT_MAX_DAY}
          step={1}
          inputMode="numeric"
          placeholder={strings.discount.freeAfterPlaceholder}
          value={value.freeAfterDays}
          onChange={(e) => update({ freeAfterDays: e.target.value })}
          helperText={strings.discount.freeAfterHelp}
          error={errors.freeAfterDays}
        />
      )}

      <div className="rounded-xl border border-ink-200 bg-surface p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wide text-ink-400">
          {strings.discount.previewTitle}
        </p>

        {value.mode === 'NONE' ? (
          <p className="text-sm text-ink-500 mt-1.5">{strings.discount.previewNoDiscount}</p>
        ) : preview ? (
          <div className="mt-1.5 space-y-1.5">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="font-display text-2xl font-bold text-ink-900 tabular-nums">
                {formatPrice(preview.finalPrice)}
              </span>
              {preview.percent > 0 && !preview.free && (
                <>
                  <span className="text-xs text-ink-400 line-through tabular-nums">
                    {formatPrice(preview.basePrice)}
                  </span>
                  <span className="text-[11px] font-bold text-coral-600">
                    −{Math.round(preview.percent)}%
                  </span>
                </>
              )}
            </div>

            {value.mode === 'SCHEDULE' && (
              <ul className="text-xs text-ink-500 space-y-0.5">
                {value.steps.map((step, index) => (
                  <li key={index}>
                    {strings.discount.previewStep
                      .replace('{day}', step.dayOffset || '?')
                      .replace('{percent}', step.percent || '?')}
                  </li>
                ))}
                {value.freeEnabled && value.freeAfterDays && (
                  <li className="font-semibold text-mint-700">
                    {strings.discount.previewFree} {value.freeAfterDays}
                  </li>
                )}
              </ul>
            )}

            {preview.nextChangeOn && (
              <p className="text-xs text-ink-500">
                {strings.discount.previewNext} <strong>{formatShortDate(preview.nextChangeOn)}</strong>
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-ink-500 mt-1.5">{strings.discount.previewEnterPrice}</p>
        )}
      </div>
    </section>
  );
};
