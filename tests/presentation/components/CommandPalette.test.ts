import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  CommandPalette,
  CommandPaletteOptions,
} from '../../../src/presentation/components/CommandPalette';

describe('CommandPalette', () => {
  let container: HTMLElement;
  let options: CommandPaletteOptions;
  let commandPalette: CommandPalette;

  beforeEach(() => {
    container = document.createElement('div');
    options = {
      onInput: vi.fn(),
      onSelect: vi.fn(),
      onIconSelect: vi.fn(),
      onCommandSelect: vi.fn(),
      onClose: vi.fn(),
    };
    commandPalette = new CommandPalette(container, options);
  });

  it('should render items in the correct order', () => {
    commandPalette.show();

    const listItems = container.querySelectorAll('li');
    // Expected order:
    // 1. Icon
    // 2. Search Nodes
    // 3. Import
    // 4. Export

    // Note: The actual text content might contain icons or be slightly different,
    // so we'll check for the topic text which we know from the source.
    // Based on source:
    // { id: 'icon', topic: '> Icon', type: 'command' }
    // { id: 'search-nodes', topic: '> Search Nodes', type: 'command' }
    // { id: 'import', topic: '> Import', type: 'command' }
    // { id: 'export', topic: '> Export', type: 'command' }

    expect(listItems.length).toBe(4);
    expect(listItems[0].textContent).toContain('> Icon');
    expect(listItems[1].textContent).toContain('> Search Nodes');
    expect(listItems[2].textContent).toContain('> Import');
    expect(listItems[3].textContent).toContain('> Export');
  });

  it('should not render disabled features', () => {
    options.disabledFeatures = ['icon', 'export'];
    const palette = new CommandPalette(container, options);
    palette.show();

    const listItems = container.querySelectorAll('li');
    // Expected order:
    // 1. Search Nodes
    // 2. Import

    expect(listItems.length).toBe(2);
    expect(listItems[0].textContent).toContain('> Search Nodes');
    expect(listItems[1].textContent).toContain('> Import');
    expect(Array.from(listItems).some((li) => li.textContent?.includes('> Icon'))).toBe(false);
    expect(Array.from(listItems).some((li) => li.textContent?.includes('> Export'))).toBe(false);
  });

  it('should support custom commands', () => {
    const handler = vi.fn();
    const customCmd = {
      id: 'custom-1',
      topic: 'Custom Action',
      execute: handler,
    };

    // Register custom command
    commandPalette.addCustomCommand(customCmd);
    commandPalette.show();

    const listItems = container.querySelectorAll('li');
    // Default 4 + 1 custom
    expect(listItems.length).toBe(5);
    expect(listItems[4].textContent).toContain('Custom Action');

    // Simulate clicking the custom command
    const customItem = Array.from(listItems).find((li) =>
      li.textContent?.includes('Custom Action'),
    );
    customItem?.click();

    expect(handler).toHaveBeenCalled();
  });

  describe('event propagation isolation', () => {
    it('should not propagate click events on list items to container', () => {
      const containerClick = vi.fn();
      container.addEventListener('click', containerClick);

      const customHandler = vi.fn();
      commandPalette.addCustomCommand({
        id: 'custom-1',
        topic: 'Custom Action',
        execute: customHandler,
      });

      // 1. Submenu transition (> Icon) and icon item click
      commandPalette.show();
      const iconMenuItem = Array.from(container.querySelectorAll('li')).find((li) =>
        li.textContent?.includes('> Icon'),
      );
      iconMenuItem?.click();
      expect(containerClick).not.toHaveBeenCalled();

      const goodIconItem = Array.from(container.querySelectorAll('li')).find((li) =>
        li.textContent?.includes('Good'),
      );
      goodIconItem?.click();
      expect(options.onIconSelect).toHaveBeenCalledWith('blue_circle');
      expect(containerClick).not.toHaveBeenCalled();

      // 2. Search result item click
      commandPalette.show();
      const searchMenuItem = Array.from(container.querySelectorAll('li')).find((li) =>
        li.textContent?.includes('> Search Nodes'),
      );
      searchMenuItem?.click();
      commandPalette.setResults([{ id: 'node-1', topic: 'Target Node' }]);
      const resultItem = Array.from(container.querySelectorAll('li')).find((li) =>
        li.textContent?.includes('Target Node'),
      );
      resultItem?.click();
      expect(options.onSelect).toHaveBeenCalledWith('node-1');
      expect(containerClick).not.toHaveBeenCalled();

      // 3. Custom command item click
      commandPalette.show();
      const customItem = Array.from(container.querySelectorAll('li')).find((li) =>
        li.textContent?.includes('Custom Action'),
      );
      customItem?.click();
      expect(customHandler).toHaveBeenCalled();
      expect(containerClick).not.toHaveBeenCalled();
    });

    it('should stop propagation of click, mousedown, dblclick, wheel, and paste inside command-palette', () => {
      const paletteEl = container.querySelector('.command-palette') as HTMLElement;
      const inputEl = paletteEl.querySelector('input') as HTMLInputElement;
      const listEl = paletteEl.querySelector('ul') as HTMLElement;

      const containerClick = vi.fn();
      const containerMousedown = vi.fn();
      const containerDblclick = vi.fn();
      const containerWheel = vi.fn();
      const containerPaste = vi.fn();

      container.addEventListener('click', containerClick);
      container.addEventListener('mousedown', containerMousedown);
      container.addEventListener('dblclick', containerDblclick);
      container.addEventListener('wheel', containerWheel);
      container.addEventListener('paste', containerPaste);

      commandPalette.show();

      paletteEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      paletteEl.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      paletteEl.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      listEl.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY: 100 }));
      inputEl.dispatchEvent(new Event('paste', { bubbles: true }));

      expect(containerClick).not.toHaveBeenCalled();
      expect(containerMousedown).not.toHaveBeenCalled();
      expect(containerDblclick).not.toHaveBeenCalled();
      expect(containerWheel).not.toHaveBeenCalled();
      expect(containerPaste).not.toHaveBeenCalled();
    });

    it('should close palette and stop propagation on overlay events', () => {
      const paletteEl = container.querySelector('.command-palette') as HTMLElement;
      const overlayEl = paletteEl.previousElementSibling as HTMLElement;

      const containerClick = vi.fn();
      const containerMousedown = vi.fn();
      const containerDblclick = vi.fn();
      const containerWheel = vi.fn();

      container.addEventListener('click', containerClick);
      container.addEventListener('mousedown', containerMousedown);
      container.addEventListener('dblclick', containerDblclick);
      container.addEventListener('wheel', containerWheel);

      commandPalette.show();

      overlayEl.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      overlayEl.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      overlayEl.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY: 100 }));
      overlayEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));

      expect(options.onClose).toHaveBeenCalledTimes(1);
      expect(paletteEl.style.display).toBe('none');
      expect(containerClick).not.toHaveBeenCalled();
      expect(containerMousedown).not.toHaveBeenCalled();
      expect(containerDblclick).not.toHaveBeenCalled();
      expect(containerWheel).not.toHaveBeenCalled();
    });
  });
});
