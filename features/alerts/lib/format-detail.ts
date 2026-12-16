const DECIMAL = /^-?\d+\.\d+$/;
const INTEGER = /^-?\d+$/;
const RATIO_KEY = /confidence|score|similarity|probability|ratio/i;
const PERCENT_DIGITS = 1;
const PLAIN_DIGITS = 2;

const percent = (ratio: number) =>
  `${Number((ratio * 100).toFixed(PERCENT_DIGITS))}%`;

const numberOf = (key: string, value: string | number) => {
  if (typeof value === "number") return value;
  if (DECIMAL.test(value)) return Number(value);
  if (RATIO_KEY.test(key) && INTEGER.test(value)) return Number(value);
  return null;
};

export const formatDetailValue = (
  key: string,
  value: string | number | string[],
) => {
  if (Array.isArray(value)) return value.join(", ");
  const number = numberOf(key, value);
  if (number === null) return String(value);
  const isRatio =
    Math.abs(number) <= 1 &&
    (RATIO_KEY.test(key) || (!Number.isInteger(number) && number !== 0));
  if (isRatio) return percent(number);
  if (Number.isInteger(number)) return String(value);
  return String(Number(number.toFixed(PLAIN_DIGITS)));
};
