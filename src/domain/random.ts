export interface RandomProvider {
  next(): number;
}

export class MathRandomProvider implements RandomProvider {
  next(): number {
    return Math.random();
  }
}

export class SeededRandomProvider implements RandomProvider {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed >>> 0;
  }

  next(): number {
    this.seed = (1664525 * this.seed + 1013904223) >>> 0;
    return this.seed / 0x100000000;
  }
}

export function shuffle<T>(items: readonly T[], random: RandomProvider): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random.next() * (index + 1));
    [copy[index], copy[target]] = [copy[target] as T, copy[index] as T];
  }
  return copy;
}
