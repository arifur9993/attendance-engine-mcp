/** Tiny helpers shared across tool handlers. */

/**
 * Serialize a value as pretty JSON and wrap it as an MCP text-content block.
 * Centralised so every tool's response shape stays consistent.
 */
export function jsonText(value: unknown): { type: 'text'; text: string } {
  return { type: 'text', text: JSON.stringify(value, null, 2) };
}
