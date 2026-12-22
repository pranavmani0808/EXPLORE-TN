/** Months (0 = January) with days below 33°C and under 60 mm of rain. */
export const pleasantMonths = (climate: number[][]): number[] =>
  climate.flatMap(([high, , rain], i) => (high! < 33 && rain! < 60 ? [i] : []));
