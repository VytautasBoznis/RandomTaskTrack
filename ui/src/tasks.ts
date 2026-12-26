/**
 * Which care line or sowing step a task or schedule came from. The server
 * stashes it in the payload precisely so this does not have to reverse-engineer
 * it out of the title, which carries the plant's name too.
 */
export function careTitleOf(data: string): string | null {
  try {
    const parsed = JSON.parse(data) as { careTitle?: unknown };

    return typeof parsed.careTitle === 'string' ? parsed.careTitle : null;
  } catch {
    return null;
  }
}
