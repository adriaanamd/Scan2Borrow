export function requiredElement<T extends Element = Element>(
  root: ParentNode | null | undefined,
  selector: string,
): T {
  const element = root?.querySelector<T>(selector);
  if (!element) {
    throw new Error('Required element not found: ' + selector);
  }

  return element;
}

export function optionalElement<T extends Element = Element>(
  root: ParentNode | null | undefined,
  selector: string,
): T | null {
  return root?.querySelector<T>(selector) || null;
}

export function setText(node: Node | null | undefined, value: unknown): Node | null | undefined {
  if (node) {
    node.textContent = String(value ?? '');
  }

  return node;
}

export function clear(node: ParentNode | null | undefined): void {
  node?.replaceChildren();
}
