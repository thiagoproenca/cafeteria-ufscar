export const num = (v: number | string | null | undefined) => Number(v ?? 0);
export const round2 = (n: number) => Math.round(n * 100) / 100;
export const brl = (v: number | string) =>
  num(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
export const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();
export const parseMoney = (s: string) => {
  const n = parseFloat(s.replace(',', '.'));
  return Number.isNaN(n) ? 0 : round2(n);
};
export const moneyInput = (n: number) => String(round2(n)).replace('.', ',');
export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const errMsg = (e: unknown, fallback = 'Algo deu errado. Tente novamente.') =>
  e instanceof Error ? e.message : fallback;

export function emojiFor(name: string) {
  const n = name.toLowerCase();
  const rules: [RegExp, string][] = [
    [/caf[eé]|espresso|cappu|mocha|latte|expresso/, '☕'], [/leite/, '🥛'], [/suco|laranja/, '🍊'],
    [/[áa]gua/, '💧'], [/p[aã]o de queijo|queijo/, '🧀'], [/misto|sandu|p[aã]o/, '🥪'],
    [/coxinha|salgad|empada|pastel/, '🍗'], [/bolo/, '🍰'], [/brownie|chocolate/, '🍫'],
    [/cookie|biscoito/, '🍪'], [/refri|coca|guaran|soda/, '🥤'], [/torta|doce|pudim/, '🍮'],
  ];
  return rules.find(([re]) => re.test(n))?.[1] ?? '🍽️';
}
