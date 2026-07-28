// Native macOS menu bar. Two things live here that are easy to get wrong:
// 1. The predefined Edit items (Undo/Copy/Paste/…) are REQUIRED on macOS —
//    without them Cmd+C/V/X/Z do nothing in the textarea.
// 2. Quit is a custom item so the unsaved-changes guard can run first;
//    menu accelerators are the app's single source of keyboard shortcuts.

import { state } from './state.js';
import { openDialog, saveFile, newFile, confirmDiscardIfDirty } from './files.js';
import { setMode } from './viewmode.js';
import { toggleSidebar } from './sidebar.js';
import { cycleTheme } from './theme.js';
import { showAbout } from './about.js';
import { openFind, findNext, findPrev } from './find.js';

export async function setupMenu() {
  const menuApi = window.__TAURI__?.menu;
  if (!menuApi) return;
  const { Menu, Submenu, MenuItem, PredefinedMenuItem } = menuApi;

  const pre = (item) => PredefinedMenuItem.new({ item });

  const appMenu = await Submenu.new({
    text: 'Easy MD',
    items: [
      await MenuItem.new({ text: 'About Easy MD', action: () => showAbout() }),
      await pre('Separator'),
      await pre('Hide'),
      await pre('HideOthers'),
      await pre('ShowAll'),
      await pre('Separator'),
      await MenuItem.new({
        text: 'Quit Easy MD',
        accelerator: 'CmdOrCtrl+Q',
        action: async () => {
          if (await confirmDiscardIfDirty()) {
            await window.__TAURI__.core.invoke('quit');
          }
        },
      }),
    ],
  });

  const fileMenu = await Submenu.new({
    text: 'File',
    items: [
      await MenuItem.new({ text: 'New File', accelerator: 'CmdOrCtrl+N', action: () => newFile() }),
      await MenuItem.new({ text: 'Open…', accelerator: 'CmdOrCtrl+O', action: () => openDialog() }),
      await MenuItem.new({ text: 'Save', accelerator: 'CmdOrCtrl+S', action: () => saveFile() }),
      await pre('Separator'),
      await pre('CloseWindow'),
    ],
  });

  const editMenu = await Submenu.new({
    text: 'Edit',
    items: [
      await pre('Undo'),
      await pre('Redo'),
      await pre('Separator'),
      await pre('Cut'),
      await pre('Copy'),
      await pre('Paste'),
      await pre('SelectAll'),
      await pre('Separator'),
      await MenuItem.new({ text: 'Find…', accelerator: 'CmdOrCtrl+F', action: () => openFind() }),
      await MenuItem.new({ text: 'Find Next', accelerator: 'CmdOrCtrl+G', action: () => findNext() }),
      await MenuItem.new({ text: 'Find Previous', accelerator: 'Shift+CmdOrCtrl+G', action: () => findPrev() }),
    ],
  });

  const viewMenu = await Submenu.new({
    text: 'View',
    items: [
      await MenuItem.new({ text: 'Edit Mode', accelerator: 'CmdOrCtrl+1', action: () => setMode('edit') }),
      await MenuItem.new({ text: 'Preview', accelerator: 'CmdOrCtrl+2', action: () => setMode('preview') }),
      await MenuItem.new({ text: 'Split', accelerator: 'CmdOrCtrl+3', action: () => setMode('split') }),
      await pre('Separator'),
      await MenuItem.new({ text: 'Toggle Sidebar', accelerator: 'CmdOrCtrl+B', action: () => toggleSidebar() }),
      await MenuItem.new({ text: 'Cycle Theme', action: () => cycleTheme() }),
      await pre('Separator'),
      await pre('Fullscreen'),
    ],
  });

  const windowMenu = await Submenu.new({
    text: 'Window',
    items: [await pre('Minimize'), await pre('Maximize')],
  });

  const menu = await Menu.new({ items: [appMenu, fileMenu, editMenu, viewMenu, windowMenu] });
  await menu.setAsAppMenu();
}
