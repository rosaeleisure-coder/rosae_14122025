export function amountToINRWords(amount: number): string {
  if (amount == null || isNaN(amount as any)) return "Zero Rupees Only";
  const round = Math.round(amount);
  if (round === 0) return "Zero Rupees Only";

  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function twoDigits(n: number): string {
    if (n < 20) return ones[n];
    const t = Math.floor(n / 10);
    const o = n % 10;
    return tens[t] + (o ? " " + ones[o] : "");
  }

  function threeDigits(n: number): string {
    const h = Math.floor(n / 100);
    const rest = n % 100;
    let s = "";
    if (h) s += ones[h] + " Hundred";
    if (rest) s += (s ? " ":"") + twoDigits(rest);
    return s;
  }

  // Indian numbering groups: Crore (10^7), Lakh (10^5), Thousand (10^3), Hundred
  const crore = Math.floor(round / 10000000);
  const lakh = Math.floor((round % 10000000) / 100000);
  const thousand = Math.floor((round % 100000) / 1000);
  const hundred = Math.floor((round % 1000));

  const parts: string[] = [];
  if (crore) parts.push(threeDigits(crore) + " Crore");
  if (lakh) parts.push(threeDigits(lakh) + " Lakh");
  if (thousand) parts.push(threeDigits(thousand) + " Thousand");
  if (hundred) parts.push(threeDigits(hundred));

  const words = parts.join(" ").replace(/\s+/g, " ").trim();
  return (words ? words : "Zero") + " Rupees Only";
}
