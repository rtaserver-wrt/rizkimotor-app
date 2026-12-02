// Kode harga: A=0, B=1, C=2, D=3, E=4, F=5, G=6, H=7, I=8, J=9.
// Deretan nol mulai 4 digit disingkat menjadi A + jumlah nol, misalnya
// 100000 (1 diikuti lima nol) menjadi BA5.
const PRICE_CODE = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];

export function encodePriceCode(value: number): string {
  const digits = Math.abs(Math.round(value)).toString();
  let result = "";
  let index = 0;
  while (index < digits.length) {
    if (digits[index] === "0") {
      let end = index;
      while (end < digits.length && digits[end] === "0") end += 1;
      const zeros = end - index;
      result += zeros >= 4 ? `A${zeros}` : "A".repeat(zeros);
      index = end;
      continue;
    }
    result += PRICE_CODE[Number(digits[index])];
    index += 1;
  }
  return result;
}

export function priceCodeOrDash(value: number | null | undefined): string {
  return value == null ? "-" : encodePriceCode(value);
}
