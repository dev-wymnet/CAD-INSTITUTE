// Amounts in words for receipts: 150000 → "One hundred and fifty thousand naira only".

const ones = [
  "",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function belowHundred(n: number) {
  if (n < 20) return ones[n];
  return tens[Math.floor(n / 10)] + (n % 10 ? `-${ones[n % 10]}` : "");
}

function belowThousand(n: number) {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (!hundreds) return belowHundred(rest);
  return `${ones[hundreds]} hundred${rest ? ` and ${belowHundred(rest)}` : ""}`;
}

export function nairaInWords(amount: number) {
  let rest = Math.floor(Math.abs(amount));
  if (rest === 0) return "Zero naira only";
  const parts: string[] = [];
  for (const [value, name] of [
    [1_000_000_000, "billion"],
    [1_000_000, "million"],
    [1_000, "thousand"],
  ] as const) {
    if (rest >= value) {
      parts.push(`${belowThousand(Math.floor(rest / value))} ${name}`);
      rest %= value;
    }
  }
  if (rest) parts.push(`${parts.length && rest < 100 ? "and " : ""}${belowThousand(rest)}`);
  const words = `${parts.join(" ")} naira only`;
  return words[0].toUpperCase() + words.slice(1);
}
