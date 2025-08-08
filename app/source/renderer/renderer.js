
async function sendToDM(player, text) {
  const res = await sendToDM(player, text);
  // Auto-reset Epic toggle after a single send
  const epic = document.getElementById('epicToggle');
  if (epic) epic.checked = false;
  return res;
}

// === Epic toggle helper ===
function getEpicPriority() {
  const el = document.getElementById('epicToggle');
  return (el && el.checked) ? 'epic' : 'normal';
}

document.addEventListener('DOMContentLoaded', async () => {
    const savedTheme = localStorage.getItem('preferredTheme') || 'dark-mode';
    document.body.classList.add(savedTheme);
    
    // Restore session from disk
    try {
        const savedLog = await window.sessionBridge.load();
        if (savedLog && Array.isArray(savedLog)) {
            for (const entry of savedLog) {
                appendToStory(entry.player, entry.text);
            }
        }
    } catch (err) {
        console.error("⚠️ Failed to load session:", err);
    }

    // Handle Send buttons
    const sendButtons = document.querySelectorAll('.send-btn');
        sendButtons.forEach(button => {
        button.addEventListener('click', async () => {
            const playerFieldId = button.getAttribute('data-player-field');
            const inputFieldId  = button.getAttribute('data-input');

            const playerName = document.getElementById(playerFieldId)?.value || "Unknown";
            const message    = document.getElementById(inputFieldId)?.value;
            if (!message?.trim()) return;

            appendToStory(playerName, message);

            // call the bridge with priority + auto-reset Epic toggle
            const res = await window.gptBridge.sendMessage(playerName, message, { priority: getEpicPriority() });
            const epicEl = document.getElementById('epicToggle');
            if (epicEl) epicEl.checked = false;

            // SAFELY handle the object the main process returns
            const dmText = (res && typeof res === "object")
            ? (res.success === false ? `⚠️ ${res.error}` : (res.text || "[No response]"))
            : (res || "[No response]");

            appendToStory("DM", dmText);

            const updatedLog = await window.gptBridge.getLog();
            await window.sessionBridge.save(updatedLog);

            document.getElementById(inputFieldId).value = '';
        });
    });


    // Dice roll buttons
    document.querySelectorAll('.dice-btn').forEach(button => {
        button.addEventListener('click', () => {
            const targetId = button.getAttribute('data-target');
            const sides = parseInt(button.getAttribute('data-sides'));
            const textarea = document.getElementById(targetId);
            if (textarea && sides) {
                const roll = Math.floor(Math.random() * sides) + 1;
                textarea.value += ` ->D${sides}[${roll}]`;
                textarea.focus();
            }
        });
    });

    // Clear input buttons
    document.querySelectorAll('.clear-btn').forEach(button => {
        button.addEventListener('click', () => {
            const targetId = button.getAttribute('data-target');
            const textarea = document.getElementById(targetId);
            if (textarea) textarea.value = '';
        });
    });

    // Clear session log
    const clearSessionBtn = document.getElementById('clearSessionBtn');
    if (clearSessionBtn) {
        clearSessionBtn.addEventListener('click', async () => {
            console.log("[Renderer] Clear Session clicked.");
            document.getElementById("storyBox").innerHTML = '';
            await window.gptBridge.clearLog();
            await window.sessionBridge.save([]);
        });
    }

    setupMicButtons();
});

window.menuBridge.onClearLog(async () => {
  document.getElementById("storyBox").innerHTML = '';
  await window.gptBridge.clearLog();
  await window.sessionBridge.save([]);
});

window.menuBridge.onFullReset(() => {
  alert('Full Game Reset will trigger Custom GPT reset later.');
});

window.menuBridge.onSetTheme((theme) => {
  document.body.classList.remove('dark-mode', 'light-mode', 'solarized');
  document.body.classList.add(theme);
  localStorage.setItem('preferredTheme', theme); // Save selection
});


// Append message to story window
function appendToStory(speaker, text) {
    const storyBox = document.getElementById("storyBox");
    const entry = document.createElement("div");
    entry.classList.add("story-entry");

    const span = document.createElement("span");
    span.textContent = `${speaker}: `;
    span.classList.add(
        speaker === "Atticus" ? "atticus-name" :
        speaker === "Amelia" ? "amelia-name" : "dm-name"
    );

    entry.appendChild(span);
    entry.insertAdjacentText("beforeend", text);
    storyBox.appendChild(entry);
    storyBox.scrollTop = storyBox.scrollHeight;
}

// Microphone input setup
let activeRecognition = null;

function setupMicButtons() {
    document.querySelectorAll('.mic-btn').forEach(button => {
        button.addEventListener('click', () => {
            const inputId = button.getAttribute('data-target');
            const textarea = document.getElementById(inputId);

            if (activeRecognition) {
                activeRecognition.abort();
                activeRecognition = null;
                button.textContent = '🎤';
                return;
            }

            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognition) {
                alert("Speech recognition not supported.");
                return;
            }

            const recognition = new SpeechRecognition();
            recognition.lang = 'en-US';
            recognition.interimResults = true;
            recognition.continuous = false;

            let finalTranscript = "";

            recognition.onresult = (event) => {
                let interimTranscript = "";
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    const transcript = event.results[i][0].transcript;
                    if (event.results[i].isFinal) {
                        finalTranscript += transcript + " ";
                    } else {
                        interimTranscript += transcript;
                    }
                }
                textarea.value = finalTranscript + interimTranscript;
            };

            recognition.onerror = (e) => {
                console.error("Speech recognition error:", e.error);
                activeRecognition = null;
                button.textContent = '🎤';
            };

            recognition.onend = () => {
                activeRecognition = null;
                button.textContent = '🎤';
                textarea.focus();
            };

            activeRecognition = recognition;
            recognition.start();
            button.textContent = '🛑';
        });
    });
}

// --- New: Save player state to data/players/<name>.json ---
async function savePlayerState(playerName, stateData) {
    try {
        await window.playerStateBridge.save(playerName, stateData);
        console.log(`[PlayerState] Saved state for ${playerName}.`);
    } catch (err) {
        console.error(`[PlayerState] Error saving state for ${playerName}:`, err);
    }
}
