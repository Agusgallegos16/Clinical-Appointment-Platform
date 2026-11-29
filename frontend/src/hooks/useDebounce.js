import { useCallback, useEffect, useRef, useState } from 'react';

export const useDebounce = (value, delayMs = 350) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  const timerRef = useRef(null);

  useEffect(() => {
    timerRef.current = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => clearTimeout(timerRef.current);
  }, [value, delayMs]);

  const setImmediately = useCallback((nextValue) => {
    clearTimeout(timerRef.current);
    setDebouncedValue(nextValue);
  }, []);

  return [debouncedValue, setImmediately];
};
