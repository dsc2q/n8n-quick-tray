const { app, BrowserWindow, globalShortcut, Menu, Tray, ipcMain, screen } = require('electron');
const path = require('path');
const fs = require('fs');

// Load configurations
const CONFIG_FILE = path.join(app.getPath('userData'), 'quick-tray-config.json');

let mainWindow;
let tray;

// Default configuration settings
let config = {
  n8nUrl: 'http://localhost:5678',
  n8nApiKey: '',
  globalShortcut: 'Alt+Space',
  customWebhooks: []
};

// Load saved config if exists
if (fs.existsSync(CONFIG_FILE)) {
  try {
    const raw = fs.readFileSync(CONFIG_FILE, 'utf8');
    config = { ...config, ...JSON.parse(raw) };
  } catch (err) {
    console.error('Error loading config file:', err);
  }
}

function saveConfig(newConfig) {
  config = { ...config, ...newConfig };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');
  registerHotkey();
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 650,
    height: 400,
    show: false, // Start hidden, shown on hotkey
    frame: false, // Frameless window
    resizable: false,
    transparent: true, // Transparent for custom glassmorphism
    alwaysOnTop: true,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  // Close/Hide window when it loses focus
  mainWindow.on('blur', () => {
    mainWindow.hide();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerHotkey() {
  globalShortcut.unregisterAll();

  try {
    const shortcut = config.globalShortcut || 'Alt+Space';
    const isRegistered = globalShortcut.register(shortcut, () => {
      if (!mainWindow) return;

      if (mainWindow.isVisible()) {
        mainWindow.hide();
      } else {
        // Center the window on the active display
        const cursorPoint = screen.getCursorScreenPoint();
        const activeDisplay = screen.getDisplayNearestPoint(cursorPoint);
        const { x, y, width, height } = activeDisplay.bounds;
        
        const winWidth = 650;
        const winHeight = mainWindow.getBounds().height;
        
        mainWindow.setPosition(
          Math.round(x + (width - winWidth) / 2),
          Math.round(y + (height - winHeight) / 3) // Slightly higher than vertical center for aesthetics
        );
        
        mainWindow.show();
        mainWindow.focus();
      }
    });

    if (!isRegistered) {
      console.warn(`Failed to register global shortcut: ${shortcut}`);
    } else {
      console.log(`Global shortcut registered: ${shortcut}`);
    }
  } catch (err) {
    console.error('Error registering global shortcut:', err);
  }
}

function createTray() {
  // Use a fallback built-in tray menu since we don't have the icon yet
  // Once the app builds, we'll place an icon or use a simple colored dot generator
  const iconPath = path.join(__dirname, 'assets', 'tray-icon.png');
  
  // Create an empty image as a placeholder if file does not exist yet
  // We'll generate a proper one in the next steps
  tray = new Tray(fs.existsSync(iconPath) ? iconPath : path.join(__dirname, 'main.js')); // Temp fallback
  
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Exibir Paleta (Alt + Space)', click: () => mainWindow.show() },
    { type: 'separator' },
    { label: 'Configurações', click: () => {
        mainWindow.show();
        mainWindow.webContents.send('show-settings');
      } 
    },
    { type: 'separator' },
    { label: 'Sair', click: () => {
        app.isQuitting = true;
        app.quit();
      }
    }
  ]);
  
  tray.setToolTip('n8n Quick Tray');
  tray.setContextMenu(contextMenu);
  
  // Toggle show/hide on double click
  tray.on('double-click', () => {
    mainWindow.show();
  });
}

// IPC Handlers
ipcMain.on('window-hide', () => {
  if (mainWindow) mainWindow.hide();
});

ipcMain.on('window-resize', (event, newHeight) => {
  if (mainWindow) {
    const bounds = mainWindow.getBounds();
    // Cap height to prevent overflowing screen
    const finalHeight = Math.min(Math.max(newHeight, 80), 550);
    mainWindow.setBounds({
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: finalHeight
    });
  }
});

ipcMain.handle('config-get', () => {
  return config;
});

ipcMain.on('config-save', (event, newConfig) => {
  saveConfig(newConfig);
  // Send updated config back to window in case variables changed
  if (mainWindow) {
    mainWindow.webContents.send('config-updated', config);
  }
});

ipcMain.on('log-message', (event, msg) => {
  console.log(`[RENDERER] ${msg}`);
});

// App lifecycle
app.whenReady().then(() => {
  // Ensure assets directory exists
  const assetsDir = path.join(__dirname, 'assets');
  if (!fs.existsSync(assetsDir)) {
    fs.mkdirSync(assetsDir, { recursive: true });
  }

  createWindow();
  createTray();
  registerHotkey();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Prevent app from quitting when window closes
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    // Keep running in system tray
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
