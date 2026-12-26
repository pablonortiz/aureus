interface Calculation {
  display: string;
  expression: string;
  operator?: string;
  previous?: number;
  waiting?: boolean;
  evaluated: boolean;
}

export const initial: Calculation = {display: '0', expression: '', evaluated: false};

export function formatNumber(value: string) {
  if (value.includes('e')) return value.replace('.', ',');
  const [whole, decimals] = value.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decimals === undefined ? grouped : `${grouped},${decimals}`;
}

function appendDigit(state: Calculation, digit: string): Calculation {
  const current = state.evaluated ? initial : state;
  const value = current.waiting ? '0' : current.display;
  if ((digit === '.' && value.includes('.')) || value.replace('.', '').length >= 16) {
    return state;
  }
  const display = value === '0' && digit !== '.' ? digit : value + digit;
  return {...current, display, waiting: false};
}

function evaluate(previous: number, operator: string, current: number) {
  switch (operator) {
    case '+':
      return previous + current;
    case '−':
      return previous - current;
    case '×':
      return previous * current;
    case '÷':
      return previous / current;
    case '%':
      return (previous * current) / 100;
    default:
      return NaN;
  }
}

function result(state: Calculation): Calculation {
  const {previous, operator, display, waiting} = state;
  if (previous === undefined || !operator || waiting) return state;
  const value = evaluate(previous, operator, Number(display));
  if (!Number.isFinite(value)) return {...initial, display: 'Error'};
  return {
    display: String(Number.isSafeInteger(value) ? value : Number(value.toPrecision(15))),
    expression: `${formatNumber(String(previous))} ${operator} ${formatNumber(display)}`,
    evaluated: true,
  };
}

function operate(state: Calculation, operator: string): Calculation {
  if (operator === '%' && state.operator && state.previous !== undefined && !state.waiting) {
    const base = ['+', '−'].includes(state.operator) ? state.previous : 1;
    return {...state, display: String((Number(state.display) * base) / 100)};
  }
  const calculation = result(state);
  if (calculation.display === 'Error') return calculation;
  return {
    ...initial,
    operator,
    waiting: true,
    display: calculation.display,
    previous: Number(calculation.display),
    expression: `${formatNumber(calculation.display)} ${operator}`,
  };
}

export function matchesCode(calculation: Calculation, code: unknown) {
  if (!calculation.evaluated || typeof code !== 'string') return false;
  if (calculation.display === code) return true;
  // Version 1.x compared the result rounded to ten decimal places.
  return String(Number(Number(calculation.display).toFixed(10))) === code;
}

export function pressKey(state: Calculation, key: string): Calculation {
  if (key === 'C') return initial;
  if (state.display === 'Error') state = initial;
  if (/^[0-9,]$/.test(key)) return appendDigit(state, key === ',' ? '.' : key);
  if (key === '=') return result(state);
  if (key === '⌫') {
    if (state.evaluated || state.waiting) return initial;
    return {...state, display: state.display.slice(0, -1) || '0'};
  }
  return operate(state, key);
}
