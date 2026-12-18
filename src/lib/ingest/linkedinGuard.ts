export function linkedInBlockedMessage(value: string): string | null {
  if (/linkedin\.com/i.test(value)) {
    return "LinkedIn pages are not fetched. Paste the profile text instead.";
  }
  return null;
}
