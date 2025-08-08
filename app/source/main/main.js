const { app, BrowserWindow, Menu,ipcMain } = require('electron');

const path = require('path');
const fs = require('fs');
require('dotenv').config();

let mainWindow;
let storyLog = [];

const OpenAI = require("openai");
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});


// Use env to control models without touching code.
// Set these to your custom GPT IDs (e.g., g-abc123...) or to aliases ('gpt-5', 'gpt-5-mini').
const EPIC_MODEL   = process.env.EPIC_MODEL   || 'gpt-5';
const NORMAL_MODEL = process.env.NORMAL_MODEL || 'gpt-5-mini';

// Simple router
function pickModel(priority, forceModel) {
  if (forceModel) return forceModel;
  return priority === 'epic' ? EPIC_MODEL : NORMAL_MODEL;
}

const SHOW_MENU = true; // Set to false to hide the menu bar

// Character save/load paths
const knowledgeDir = path.join(__dirname, 'knowledge');
const characterSaveDir = path.join(__dirname, 'data', 'characters');


// Create window
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 2800,
        height: 1440,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadFile('index.html');

    if (!SHOW_MENU) {
  mainWindow.removeMenu();
}

const template = [
  {
    label: 'Session',
    submenu: [
      {
        label: 'Clear Log',
        accelerator: 'CmdOrCtrl+L',
        click: () => {
          mainWindow.webContents.send('menu:clearLog');
        }
      }
    ]
  },
  {
    label: 'Game',
    submenu: [
      {
        label: 'Full Reset',
        click: () => {
          mainWindow.webContents.send('menu:fullReset');
        }
      }
    ]
  },
  {
    label: 'Theme',
    submenu: [
      {
        label: 'Dark Mode',
        type: 'radio',
        checked: true,
        click: () => {
          mainWindow.webContents.send('menu:setTheme', 'dark-mode');
        }
      },
      {
        label: 'Light Mode',
        type: 'radio',
        click: () => {
          mainWindow.webContents.send('menu:setTheme', 'light-mode');
        }
      },
      {
        label: 'Solarized',
        type: 'radio',
        click: () => {
          mainWindow.webContents.send('menu:setTheme', 'solarized');
        }
      }
    ]
  },
  {
    label: 'View',
    submenu: [
      {
        label: 'Toggle DevTools',
        accelerator: 'Ctrl+Shift+I',
        click: () => {
          mainWindow.webContents.toggleDevTools();
        }
      }
    ]
  }
];


const menu = Menu.buildFromTemplate(template);
Menu.setApplicationMenu(menu);


}

// --- SESSION SAVE/LOAD --- //

const dataDir = path.join(__dirname, 'data');
const sessionFilePath = path.join(dataDir, 'session.json');

// Ensure /data folder exists
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
}

// Load session.json at startup
if (fs.existsSync(sessionFilePath)) {
    try {
        const raw = fs.readFileSync(sessionFilePath, 'utf-8');
        storyLog = JSON.parse(raw);
    } catch (err) {
        console.error('Failed to read session.json at startup:', err);
        storyLog = [];
    }
}

ipcMain.handle('sessionBridge:load', async () => {
    console.log('[sessionBridge] Load request received.');
    return storyLog;
});

ipcMain.handle('sessionBridge:save', async (_event, log) => {
    try {
        console.log('[sessionBridge] Save request received.');
        console.log('[sessionBridge] Writing to:', sessionFilePath);
        
        storyLog = log;
        if (!Array.isArray(log) || log.length === 0) {
          console.warn('[sessionBridge] Received empty log — nothing to save?');
          }
        fs.writeFileSync(sessionFilePath, JSON.stringify(log, null, 2), 'utf-8');
        console.log('[sessionBridge] Successfully wrote session.json');
        
        return { success: true };
    } catch (err) {
        console.error('[sessionBridge] Failed to save session.json:', err);
        return { success: false, error: err.message };
    }
});

// Ensure folder exists
if (!fs.existsSync(characterSaveDir)) {
    fs.mkdirSync(characterSaveDir, { recursive: true });
}

// Load character state
ipcMain.handle('characterBridge:load', async (_event, playerName) => {
    const savePath = path.join(characterSaveDir, `${playerName.toLowerCase()}.json`);
    const defaultPath = path.join(knowledgeDir, `pc_${playerName.toLowerCase()}.json`);

    try {
        if (fs.existsSync(savePath)) {
            return JSON.parse(fs.readFileSync(savePath, 'utf-8'));
        } else if (fs.existsSync(defaultPath)) {
            return JSON.parse(fs.readFileSync(defaultPath, 'utf-8'));
        } else {
            return { name: playerName, error: 'No save or template found.' };
        }
    } catch (err) {
        console.error(`Failed to load character ${playerName}:`, err);
        return { name: playerName, error: 'Load failed' };
    }
});

// Save character state
ipcMain.handle('characterBridge:save', async (_event, playerName, stateObj) => {
    const savePath = path.join(characterSaveDir, `${playerName.toLowerCase()}.json`);
    try {
        fs.writeFileSync(savePath, JSON.stringify(stateObj, null, 2), 'utf-8');
        return { success: true };
    } catch (err) {
        console.error(`Failed to save character ${playerName}:`, err);
        return { success: false, error: err.message };
    }
});

// ===== GPT MESSAGE HANDLING =====
ipcMain.handle('gptBridge:sendMessage', async (event, player, message, opts = {}) => {
  const { priority = 'normal', forceModel } = opts;
  const model = pickModel(priority, forceModel);

  // Token budget: bigger for epic scenes
  const maxTokens = (priority === 'epic') ? 2000 : 600;

  try {
    const response = await openai.chat.completions.create({
      model,
      max_completion_tokens: maxTokens,
      messages: [
        // No system prompt — your custom GPT carries its own instructions/files
        { role: "user", content: `${player} says: ${message}` }
      ],
    });

    // Robust extraction
    let text = "";
    try {
      text = response?.choices?.[0]?.message?.content ?? "";
      if (Array.isArray(text)) {
        text = text.map(p => (typeof p === "string" ? p : (p?.text ?? p?.content ?? ""))).join("");
      }
      if (!text) {
        text = response?.choices?.[0]?.text
            ?? response?.output_text
            ?? response?.data?.[0]?.text
            ?? "";
      }
    } catch { text = ""; }

    // Length guard
    const finishReason = response?.choices?.[0]?.finish_reason;
    if (finishReason === "length") {
      const note = "\n\n[Response truncated — say 'continue' to get the rest.]";
      text = text ? (text + note) : "[Response truncated — say 'continue' to get the rest.]";
    }

    if (!text) {
      text = "[dev] Raw response preview:\n" + JSON.stringify(response, null, 2).slice(0, 2000);
    }

    // Log + persist
    storyLog.push({ player, text: message });
    storyLog.push({ player: "DM", text });
    const sessionFilePath = path.join(__dirname, 'data', 'session.json');
    fs.writeFileSync(sessionFilePath, JSON.stringify(storyLog, null, 2), 'utf-8');

    return { success: true, modelUsed: model, text };
  } catch (err) {
    console.error("GPT error:", err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('gptBridge:getLog', async () => {
    return storyLog;
});

ipcMain.handle('gptBridge:clearLog', async () => {
    console.log("[gptBridge] Clearing log and session file.");
    storyLog = [];
    try {
        console.log("[clearLog] Clearing session file at:", sessionFilePath);
        fs.writeFileSync(sessionFilePath, '[]', 'utf-8');
    } catch (err) {
        console.error('Failed to clear session.json:', err);
    }
});

// App startup
app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
