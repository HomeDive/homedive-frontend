export function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tagName = target.tagName.toLowerCase();

  return (
    target.isContentEditable ||
    target.getAttribute('contenteditable') === 'true' ||
    target.getAttribute('contenteditable') === '' ||
    tagName === 'input' ||
    tagName === 'textarea' ||
    tagName === 'select'
  );
}

export function getNextActiveConstituencyCode(
  constituencyCodes: string[],
  activeConstituencyCode: string | undefined,
  direction: 'next' | 'previous',
): string | undefined {
  if (constituencyCodes.length === 0) {
    return undefined;
  }

  const currentIndex = constituencyCodes.indexOf(activeConstituencyCode ?? '');

  if (currentIndex === -1) {
    return direction === 'next'
      ? constituencyCodes[0]
      : constituencyCodes[constituencyCodes.length - 1];
  }

  return direction === 'next'
    ? constituencyCodes[(currentIndex + 1) % constituencyCodes.length]
    : constituencyCodes[
        (currentIndex - 1 + constituencyCodes.length) % constituencyCodes.length
      ];
}
