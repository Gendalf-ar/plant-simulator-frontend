import { useState, useEffect, useRef, type ChangeEvent, type FocusEvent } from 'react';

interface DecimalInputProps {
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  decimals?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export const DecimalInput = ({
  value,
  onChange,
  decimals = 1,
  min,
  max,
  placeholder = '',
  disabled = false,
  className = '',
}: DecimalInputProps) => {
  const [displayValue, setDisplayValue] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (value === null || value === undefined || isNaN(value)) {
      setDisplayValue('');
    } else {
      setDisplayValue(value.toFixed(decimals));
    }
  }, [value, decimals]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value;

    if (raw === '') {
      onChange(null);
      return;
    }

    let cleaned = raw.replace(/[^0-9.]/g, '');

    const parts = cleaned.split('.');
    if (parts.length > 2) {
      cleaned = parts[0] + '.' + parts.slice(1).join('');
    }

    if (cleaned.includes('.')) {
      const [integerPart, decimalPart] = cleaned.split('.');
      if (decimalPart.length > decimals) {
        cleaned = integerPart + '.' + decimalPart.slice(0, decimals);
      }
    }

    const num = parseFloat(cleaned);
    if (isNaN(num)) {
      if (cleaned.length > 0) {
        let intPart = cleaned.slice(0, cleaned.length - decimals > 0 ? cleaned.length - decimals : 1);
        let decPart = cleaned.slice(-decimals);
        if (intPart === '') intPart = '0';
        while (decPart.length < decimals) decPart += '0';
        const formatted = parseFloat(intPart + '.' + decPart);
        if (!isNaN(formatted)) {
          setDisplayValue(formatted.toFixed(decimals));
          onChange(formatted);
          return;
        }
      }
      onChange(null);
      return;
    }

    if (min !== undefined && num < min) {
      onChange(min);
      setDisplayValue(min.toFixed(decimals));
      return;
    }
    if (max !== undefined && num > max) {
      onChange(max);
      setDisplayValue(max.toFixed(decimals));
      return;
    }

    setDisplayValue(num.toFixed(decimals));
    onChange(num);
  };

  const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    if (!isNaN(val)) {
      let clamped = val;
      if (min !== undefined) clamped = Math.max(clamped, min);
      if (max !== undefined) clamped = Math.min(clamped, max);
      setDisplayValue(clamped.toFixed(decimals));
      onChange(clamped);
    } else {
      if (e.target.value !== '') {
        onChange(null);
        setDisplayValue('');
      }
    }
  };

  const handleFocus = (e: FocusEvent<HTMLInputElement>) => {
    e.target.select();
  };

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="decimal"
      value={displayValue}
      onChange={handleChange}
      onBlur={handleBlur}
      onFocus={handleFocus}
      placeholder={placeholder}
      disabled={disabled}
      className={className}
    />
  );
};