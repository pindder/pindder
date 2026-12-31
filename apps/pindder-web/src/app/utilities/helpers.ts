export function removeEmptyFields<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, value]) => {
      // Define what counts as "empty"
      return value !== null && value !== undefined && value !== '';
    })
  ) as Partial<T>;
}

export function getDateInDays(days: number, from: Date = new Date()): Date {
  const result = new Date(from);
  result.setDate(result.getDate() + days);
  return result;
}