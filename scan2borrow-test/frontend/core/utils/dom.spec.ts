import { clear, optionalElement, requiredElement, setText } from '@app/core/utils/dom';

describe('dom helpers', () => {
  it('finds required elements and throws when missing', () => {
    const root = document.createElement('div');
    const child = document.createElement('span');
    child.className = 'target';
    root.appendChild(child);

    expect(requiredElement(root, '.target')).toBe(child);
    expect(() => requiredElement(root, '.missing')).toThrow('Required element not found: .missing');
  });

  it('returns null for missing optional elements', () => {
    const root = document.createElement('div');
    expect(optionalElement(root, '.missing')).toBeNull();
    expect(optionalElement(null, '.missing')).toBeNull();
  });

  it('sets text content safely and clears children', () => {
    const node = document.createElement('div');
    node.innerHTML = '<span>old</span>';
    setText(node, 'new text');
    expect(node.textContent).toBe('new text');
    expect(setText(null, 'ignored')).toBeNull();

    node.appendChild(document.createElement('b'));
    clear(node);
    expect(node.childNodes.length).toBe(0);
  });
});
