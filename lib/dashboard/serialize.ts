/**
 * Ensures data crossing the Server → Client boundary is JSON-serializable.
 */
export function toPlainObject<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
