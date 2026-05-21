// Cache DOM elements
const searchInput = document.getElementById('search-input');
const resultsList = document.getElementById('results-list');
const emptyState = document.getElementById('empty-state');
const btnOpenSettings = document.getElementById('btn-open-settings');
const btnCloseSettings = document.getElementById('btn-close-settings');
const paletteView = document.getElementById('palette-view');
const settingsView = document.getElementById('settings-view');

const inputN8nUrl = document.getElementById('input-n8n-url');
const inputN8nKey = document.getElementById('input-n8n-key');
const inputShortcut = document.getElementById('input-shortcut');
const webhookTableBody = document.getElementById('webhook-table-body');
const btnAddWebhook = document.getElementById('btn-add-webhook');
const btnSaveSettings = document.getElementById('btn-save-settings');
const settingsStatusMsg = document.getElementById('settings-status-msg');

let appConfig = null;
let allItems = []; // List of all commands (n8n workflows + manual webhooks)
let filteredItems = [];
let selectedIndex = 0;

// Initialize app config
async function init() {
  try {
    appConfig = await window.electronAPI.getConfig();
    
    // Load inputs in settings panel
    inputN8nUrl.value = appConfig.n8nUrl || 'http://localhost:5678';
    inputN8nKey.value = appConfig.n8nApiKey || '';
    inputShortcut.value = appConfig.globalShortcut || 'Alt+Space';

    renderWebhookRows(appConfig.customWebhooks || []);
    
    // Load workflows and build items list
    await reloadData();
  } catch (err) {
    log(`Init failed: ${err.message}`);
  }
}

// Log message to main process console
function log(msg) {
  window.electronAPI.logToServer(msg);
}

// Show message in settings panel
function showStatus(msg, type = 'success') {
  settingsStatusMsg.textContent = msg;
  settingsStatusMsg.className = `status-msg ${type}`;
  setTimeout(() => {
    settingsStatusMsg.textContent = '';
  }, 4000);
}

// ── DATA FETCHING ─────────────────────────────────────────────────────────

/**
 * Fetches all workflows from n8n API and merges with manual custom webhooks.
 */
async function reloadData() {
  allItems = [];
  
  // 1. Add custom manual webhooks
  if (appConfig.customWebhooks && appConfig.customWebhooks.length > 0) {
    appConfig.customWebhooks.forEach((hook) => {
      if (hook.trigger && hook.url) {
        allItems.push({
          type: 'custom',
          name: hook.name || `Webhook ${hook.trigger}`,
          trigger: hook.trigger,
          url: hook.url,
          icon: '⚡'
        });
      }
    });
  }

  // 2. Fetch active workflows from n8n REST API (if key is provided)
  if (appConfig.n8nApiKey) {
    try {
      const url = `${appConfig.n8nUrl.replace(/\/$/, '')}/api/v1/workflows`;
      log(`Fetching workflows from: ${url}`);
      
      const response = await fetch(url, {
        headers: {
          'X-N8N-API-KEY': appConfig.n8nApiKey,
          'Accept': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        const workflows = result.data || [];
        
        // Filter active workflows that have a Webhook node
        workflows.forEach((wf) => {
          if (wf.active) {
            allItems.push({
              type: 'workflow',
              id: wf.id,
              name: wf.name,
              trigger: wf.name.toLowerCase().replace(/\s+/g, '-'),
              url: `${appConfig.n8nUrl.replace(/\/$/, '')}/webhook/${wf.id}`,
              icon: '📁'
            });
          }
        });
        log(`Loaded ${workflows.length} workflows successfully.`);
      } else {
        log(`Failed to fetch workflows: Status ${response.status}`);
      }
    } catch (err) {
      log(`Error connecting to n8n API: ${err.message}`);
    }
  }

  // Set default fallback if empty
  if (allItems.length === 0) {
    allItems.push({
      type: 'info',
      name: 'Nenhum comando configurado. Vá em Configurações (Ctrl+,) para adicionar!',
      trigger: '',
      url: '',
      icon: 'ℹ️'
    });
  }

  applyFilter();
}

// ── PALETTE RENDERING & FILTERING ─────────────────────────────────────────

function applyFilter() {
  const query = searchInput.value.trim().toLowerCase();
  
  if (!query) {
    filteredItems = [...allItems];
  } else {
    // If user starts typing a command trigger (e.g. /nota)
    filteredItems = allItems.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        (item.trigger && item.trigger.toLowerCase().includes(query))
    );
  }

  selectedIndex = 0;
  renderResults();
}

function renderResults() {
  resultsList.innerHTML = '';
  
  if (filteredItems.length === 0) {
    emptyState.classList.remove('hidden');
    adjustWindowHeight();
    return;
  }
  
  emptyState.classList.add('hidden');

  filteredItems.forEach((item, index) => {
    const itemEl = document.createElement('div');
    itemEl.className = `result-item ${index === selectedIndex ? 'selected' : ''}`;
    
    // Check if the item type is workflow vs manual webhook
    const badgeText = item.type === 'workflow' ? 'n8n Workflow' : item.type === 'custom' ? 'Custom Hook' : 'Info';
    
    itemEl.innerHTML = `
      <div class="result-icon">${item.icon}</div>
      <div class="result-details">
        <div class="result-name">${item.name}</div>
        <div class="result-path">${item.trigger ? item.trigger : '(sem comando)'}</div>
      </div>
      <div class="result-badge">${badgeText}</div>
    `;

    itemEl.addEventListener('click', () => {
      selectedIndex = index;
      executeSelected();
    });

    resultsList.appendChild(itemEl);
  });

  // Highlight selected element visible on viewport scroll
  const selectedEl = resultsList.children[selectedIndex];
  if (selectedEl) {
    selectedEl.scrollIntoView({ block: 'nearest' });
  }

  adjustWindowHeight();
}

/**
 * Dynamically resizes the Electron window height depending on how many list items are visible.
 * Prevents large empty borders and maintains tight glassmorphism aesthetics.
 */
function adjustWindowHeight() {
  // Wait short tick for DOM adjustment
  setTimeout(() => {
    const isSettingsActive = settingsView.classList.contains('active');
    
    if (isSettingsActive) {
      window.electronAPI.resizeWindow(520);
    } else {
      // Calculate search bar + footer + (itemCount * itemHeight)
      const searchBarHeight = 60;
      const footerHeight = 36;
      const itemCount = filteredItems.length;
      
      let containerHeight = searchBarHeight + footerHeight;
      if (itemCount > 0) {
        // approx 56px per row + padding margins
        containerHeight += Math.min(itemCount * 56 + 16, 380);
      } else {
        // empty state height
        containerHeight += 120;
      }
      
      window.electronAPI.resizeWindow(containerHeight);
    }
  }, 30);
}

// ── EXECUTE COMMAND ───────────────────────────────────────────────────────

/**
 * Triggers the selected webhook action. Supports parameter parsing.
 * e.g. If search input is `/nota Comprar leite`, and command trigger is `/nota`,
 * it sends `{ "text": "Comprar leite" }` in the POST request body.
 */
async function executeSelected() {
  const item = filteredItems[selectedIndex];
  if (!item || !item.url) return;

  const rawInput = searchInput.value.trim();
  let args = '';

  // Extract arguments if query starts with trigger
  if (item.trigger && rawInput.startsWith(item.trigger)) {
    args = rawInput.substring(item.trigger.length).trim();
  } else if (item.trigger && rawInput.startsWith('/')) {
    // general space parsing
    const parts = rawInput.split(' ');
    if (parts[0].toLowerCase() === item.trigger.toLowerCase()) {
      args = parts.slice(1).join(' ');
    }
  } else {
    // If they searched workflow name instead of typing the slash trigger
    args = rawInput;
  }

  // Trigger loading UI feedback in search input placeholder
  const originalPlaceholder = searchInput.placeholder;
  searchInput.value = '';
  searchInput.placeholder = `Executando "${item.name}"...`;
  searchInput.disabled = true;

  try {
    log(`Executing action: ${item.name} | URL: ${item.url}`);
    
    // Call the webhook (Always send as POST)
    const response = await fetch(item.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        command: item.trigger,
        text: args,
        timestamp: new Date().toISOString()
      })
    });

    if (response.ok) {
      log(`Execution success for ${item.name}`);
    } else {
      log(`Execution failed for ${item.name}: Status ${response.status}`);
    }
  } catch (err) {
    log(`Network execution error: ${err.message}`);
  } finally {
    // Reset inputs and hide the window automatically
    searchInput.placeholder = originalPlaceholder;
    searchInput.disabled = false;
    searchInput.focus();
    window.electronAPI.hideWindow();
  }
}

// ── SETTINGS HANDLING ─────────────────────────────────────────────────────

function renderWebhookRows(webhooks) {
  webhookTableBody.innerHTML = '';
  
  webhooks.forEach((hook, index) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><input type="text" class="wh-trigger" value="${hook.trigger || ''}" placeholder="/comando"></td>
      <td><input type="text" class="wh-name" value="${hook.name || ''}" placeholder="Minha Ação"></td>
      <td><input type="url" class="wh-url" value="${hook.url || ''}" placeholder="http://localhost:5678/webhook-test/..."></td>
      <td><button class="action-btn" data-index="${index}" title="Excluir">🗑️</button></td>
    `;
    
    // Wire up delete button
    row.querySelector('.action-btn').addEventListener('click', (e) => {
      const idx = parseInt(e.target.getAttribute('data-index'), 10);
      webhooks.splice(idx, 1);
      renderWebhookRows(webhooks);
    });

    webhookTableBody.appendChild(row);
  });
}

function gatherWebhooksFromUI() {
  const webhooks = [];
  const rows = webhookTableBody.querySelectorAll('tr');
  
  rows.forEach((row) => {
    const trigger = row.querySelector('.wh-trigger').value.trim();
    const name = row.querySelector('.wh-name').value.trim();
    const url = row.querySelector('.wh-url').value.trim();
    
    if (trigger && url) {
      webhooks.push({ trigger, name: name || trigger, url });
    }
  });

  return webhooks;
}

// ── EVENT LISTENERS ───────────────────────────────────────────────────────

// Keyboard Navigation & Search
searchInput.addEventListener('input', applyFilter);

searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    selectedIndex = (selectedIndex + 1) % filteredItems.length;
    renderResults();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    selectedIndex = (selectedIndex - 1 + filteredItems.length) % filteredItems.length;
    renderResults();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    executeSelected();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    window.electronAPI.hideWindow();
  } else if (e.ctrlKey && e.key === ',') {
    e.preventDefault();
    openSettingsView();
  } else if (e.ctrlKey && e.key.toLowerCase() === 'r') {
    e.preventDefault();
    reloadData();
  }
});

// View switching
function openSettingsView() {
  paletteView.classList.remove('active');
  settingsView.classList.add('active');
  adjustWindowHeight();
}

function closeSettingsView() {
  settingsView.classList.remove('active');
  paletteView.classList.add('active');
  searchInput.focus();
  adjustWindowHeight();
}

btnOpenSettings.addEventListener('click', openSettingsView);
btnCloseSettings.addEventListener('click', closeSettingsView);

// Add empty custom webhook row
btnAddWebhook.addEventListener('click', () => {
  const current = gatherWebhooksFromUI();
  current.push({ trigger: '', name: '', url: '' });
  renderWebhookRows(current);
});

// Save settings to Electron backend
btnSaveSettings.addEventListener('click', () => {
  const newConfig = {
    n8nUrl: inputN8nUrl.value.trim(),
    n8nApiKey: inputN8nKey.value.trim(),
    globalShortcut: inputShortcut.value.trim() || 'Alt+Space',
    customWebhooks: gatherWebhooksFromUI()
  };

  if (!newConfig.n8nUrl) {
    showStatus('A URL base do n8n é obrigatória.', 'error');
    return;
  }

  window.electronAPI.saveConfig(newConfig);
  showStatus('Configurações salvas com sucesso!');
  
  // Reload local state
  appConfig = newConfig;
  reloadData();
});

// Listen to backend updates or triggers
window.addEventListener('message', (event) => {
  // Optional messaging handling
});

// IPC event from main process to force open settings (via Tray Menu)
// In Electron, we can listen to IPC events sent to the webContents
// See window.electronAPI wrappers
document.addEventListener('DOMContentLoaded', () => {
  // Let the main process know we are loaded
  init();
});

// Settings trigger event sent from main
// A clean way is using custom listener bindings in index.html scripts or bridges,
// but we can listen directly in main process configurations.
// We'll set a standard listener:
window.addEventListener('show-settings', () => {
  openSettingsView();
});
