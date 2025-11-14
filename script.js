const effectsConfig = {
    emphasize: {
        label: "Emphasize",
        default: false,
        buttonId: "emphasizeBtn",
        apply: text => `<emphasis level="strong">${text}</emphasis>`
    },
    slowDown: {
        label: "Slow Down",
        default: false,
        buttonId: "slowDownBtn",
        prosody: `rate="x-slow"`,
        apply: text => `<prosody rate="x-slow">${text}</prosody>`
    },
    speedUp: {
        label: "Speed Up",
        default: false,
        buttonId: "speedUpBtn",
        prosody: `rate="x-fast"`,
        apply: text => `<prosody rate="x-fast">${text}</prosody>`
    },
    lowPitch: {
        label: "Low Pitch",
        default: false,
        buttonId: "lowPitchBtn",
        prosody: `pitch="low"`,
        apply: text => `<prosody pitch="low">${text}</prosody>`
    },
    highPitch: {
        label: "High Pitch",
        default: false,
        buttonId: "highPitchBtn",
        prosody: `pitch="x-high"`,
        apply: text => `<prosody pitch="x-high">${text}</prosody>`
    },

    lowVolume: {
        label: "Low Volume",
        default: false,
        buttonId: "",
        prosody: `volume="x-soft"`,
        apply: text => `<prosody volume="x-soft">${text}</prosody>`
    },

    highVolume: {
        label: "High Volume",
        default: false,
        buttonId: "",
        prosody: `volume="x-loud"`,
        apply: text => `<prosody volume="x-loud">${text}</prosody>`
    },

};

let sentenceEmotions = {
    Relaxed: false,
    Excited: false,
    Sad: false,
    Angry: false,
}

const createdEmotions = {

    Relaxed: {
        effects: {
            highPitch: false,
            lowPitch: false,
            speedUp: false,
            slowDown: true,
            highVolume: false,
            lowVolume: true,
        },
        buttonId: "relaxedBtn"
    },

    Excited: {
        effects: {
            highPitch: true,
            lowPitch: false,
            speedUp: true,
            slowDown: false,
            highVolume: false,
            lowVolume: false
        },
        buttonId: "excitedBtn"
    },

    Sad: {
        effects: {
            highPitch: false,
            lowPitch: true,
            speedUp: false,
            slowDown: true,
            highVolume: false,
            lowVolume: true,
        },
        buttonId: "sadBtn"
    },

    Angry: {
        effects: {
            highPitch: false,
            lowPitch: true,
            speedUp: true,
            slowDown: false,
            highVolume: false,
            lowVolume: false
        },
        buttonId: "angryBtn"
    }
}

// QWERTY layout
const qwertyKeys = [
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "Delete"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L", "!", "."],
    ["Z", "X", "C", "V", "B", "N", "M", ",", "?"]
];

// Select where the keyboard will be inserted
const keyboardContainer = document.getElementById("keyboard");
const currentTypedWordDiv = document.getElementById("currentTypedWord");

//Track currently typed word
let currentTypedWord = "";
let builtSentence = []; // Array of objects
let currentPopupWordIndex = null;

const effectConflicts = {
    highPitch: ["lowPitch"],
    lowPitch: ["highPitch"],
    speedUp: ["slowDown"],
    slowDown: ["speedUp"]
};

//Create keyboard buttons
qwertyKeys.forEach(row => {
    const rowDiv = document.createElement("div");
    rowDiv.classList.add("keyboard-row"); // add class 

    row.forEach(letter => {
        const btn = document.createElement("button");

        btn.textContent = letter;

        if (letter === "Delete") {
            btn.classList.add("delete-key");
        } else {
            btn.classList.add("key-btn");
        }

        btn.addEventListener("click", () => {
            const punctuationChars = [".", "?", "!"];

            if (letter === "Delete") {
                if (currentTypedWord.length > 0) {
                    currentTypedWord = currentTypedWord.slice(0, -1);
                    updateCurrentTypedWord();
                } else if (builtSentence.length > 0) {
                    builtSentence.pop();
                    updateCurrentSentenceDisplay();
                }
                return;
            }

            if (punctuationChars.includes(letter)) {
                const word = currentTypedWord;
                if (word) { addWordToSentence(word, false); }
                addWordToSentence(letter, false);
                currentTypedWord = "";
            } else { currentTypedWord += letter; }

            updateCurrentTypedWord();
        });

        rowDiv.appendChild(btn);
    });

    keyboardContainer.appendChild(rowDiv);

});

showInitialPlaceholder();

// Add placeholder animation
function showInitialPlaceholder() {
    const currentTypedEl = document.getElementById("currentTypedWord");
    currentTypedEl.setAttribute("data-placeholder", "HELLO...TYPE A WORD, CLICK IT & ADD FUN EFFECTS!");
    currentTypedEl.classList.add("typed-word-placeholder");
    currentTypedEl.textContent = "";
}



// Update the display of current typed word
function updateCurrentTypedWord() {
    currentTypedWordDiv.textContent = currentTypedWord;
}

function addWordToSentence(text, pauseAfter = false) {

    const newWord = { text, type: "word" };

    for (const effect in effectsConfig) {
        newWord[effect] = effectsConfig[effect].default;
    }

    newWord.pauseAfter = pauseAfter;
    builtSentence.push(newWord);
    updateCurrentSentenceDisplay();
}

function showWordPopup(event, wordIndex) {
    const popup = document.getElementById('wordPopup');

    popup.classList.remove('hidden'); // Make popup visible
    popup.setAttribute('aria-modal', 'true'); // Announce as modal to screen readers

    const rect = event.target.getBoundingClientRect();
    popup.style.left = `${rect.left + window.scrollX}px`;
    popup.style.top = `${rect.bottom + window.scrollY + 6}px`;

    currentPopupWordIndex = wordIndex; // Save which word in builtSentence we are editing

    for (const effect in effectsConfig) {
        const buttonId = effectsConfig[effect].buttonId;
        const popupBtn = document.getElementById(buttonId);
        if (!popupBtn) continue;

        popupBtn.classList.remove('popup-effect-active');
        popupBtn.disabled = false;

        const isActive = builtSentence[wordIndex][effect];
        if (isActive) {
            popupBtn.classList.add('popup-effect-active');
        }

        // Update aria-pressed state
        popupBtn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        popupBtn.disabled = false;
    }

    // Announce to screen readers
    announceToScreenReader(`Editing word: ${builtSentence[wordIndex].text}`);
}

window.addEventListener('resize', () => {
    const popup = document.getElementById('wordPopup');
    if (!popup.classList.contains('hidden') && currentPopupWordIndex !== null) {
        const word = document.querySelectorAll('.sentence-word')[currentPopupWordIndex];
        if (word) {
            const rect = word.getBoundingClientRect();
            popup.style.left = `${rect.left + window.scrollX}px`;
            popup.style.top = `${rect.bottom + window.scrollY + 6}px`;
        }
    }
});


function hideWordPopup() {
    const popup = document.getElementById('wordPopup');
    popup.classList.add('hidden');
    popup.setAttribute('aria-modal', 'false');
    currentPopupWordIndex = null; // Reset
}

const clearAllBtn = document.getElementById("clearAllBtn");

clearAllBtn.addEventListener('click', () => {

    builtSentence = [];
    currentTypedWord = "";
    updateCurrentTypedWord();
    updateCurrentSentenceDisplay();

    for (const key in sentenceEmotions) {
        sentenceEmotions[key] = false;
    }

    document.querySelectorAll('.emotion-Btn').forEach(btn => {
        btn.classList.remove('is-active');

    })

});


const spaceBtn = document.getElementById("spaceBtn");

// add event listener 
spaceBtn.addEventListener("click", () => {
    if (currentTypedWord.trim() !== "") {
        const trimmed = currentTypedWord.trim();
        const lastLetter = trimmed[trimmed.length - 1];

        if (lastLetter === ",") {
            const word = trimmed.slice(0, -1);
            addWordToSentence(word, true);
            updateCurrentSentenceDisplay();
        }

        else {

            let pauseAfter = false;
            let cleanText = trimmed;

            addWordToSentence(cleanText, pauseAfter);
        }

        currentTypedWord = "";
        updateCurrentTypedWord();
    }

});

playBtn.addEventListener('click', async () => {
    if (currentTypedWord.trim() !== "") {
        // User typed something but never submitted it → submit it now
        addWordToSentence(currentTypedWord.trim());
        currentTypedWord = "";
        updateCurrentTypedWord();
    }

    const ssml = buildSSMLFromSentence();

    if (ssml.length === 0) {
        showErrorMessage('Please type a sentence before playing.');
        return; // Stop if nothing to speak
    }

    // Disable play button and show loading state
    playBtn.disabled = true;
    playBtn.classList.add('loading');
    const originalHTML = playBtn.innerHTML;
    playBtn.innerHTML = '<span style="font-size: 14px;">Loading...</span>';

    try {
        await speakSentence(ssml);
    } catch (error) {
        showErrorMessage('Could not generate speech. Please check your connection and try again.');
        console.error('Error in play handler:', error);
    } finally {
        // Re-enable play button
        playBtn.disabled = false;
        playBtn.classList.remove('loading');
        playBtn.innerHTML = originalHTML;
    }
});



// Set Effects when effect button in pop up is clicked

for (const effect in effectsConfig) {
    const button = document.getElementById(`${effect}Btn`);
    if (!button) continue;

    if (button) {
        button.addEventListener("click", () => {
            if (currentPopupWordIndex === null) return;

            {
                const word = builtSentence[currentPopupWordIndex];

                const isCurrentlyActive = word[effect];

                const conflicts = effectConflicts[effect] || [];
                conflicts.forEach(conflict => {
                    word[conflict] = false;
                });

                word[effect] = !isCurrentlyActive;

                updateCurrentSentenceDisplay();
                hideWordPopup();
            }
        })
    }
}

// Clear all effects when "RESET" button in clicked

const resetButton = document.getElementById("clearAllEffects");
resetButton.addEventListener('click', () => {

    const currentWord = builtSentence[currentPopupWordIndex];
    if (!currentWord) return;

    const wordButtons = document.querySelectorAll(".sentence-word");
    const currentWordButton = wordButtons[currentPopupWordIndex];

    for (const effect in effectsConfig) {
        // set effect for word as false
        currentWord[effect] = false;

        if (currentWordButton) {
            // remove the css effect from the word button
            currentWordButton.classList.remove(`${effect}-effect`);
        }

    }
    // remove active css effect from pop up button
    const effectButtons = document.querySelectorAll("#wordPopup button");

    effectButtons.forEach((btn) => {
        btn.classList.remove('popup-effect-active');
    });

});


document.addEventListener('click', (event) => {
    const popup = document.getElementById('wordPopup');
    if (!popup.contains(event.target)) {
        hideWordPopup();
    }
});

// Toggle Emotion Function -

function toggleEmotion(selected) {

    const isCurrentlyActive = sentenceEmotions[selected];

    for (const emotion in sentenceEmotions) {
        sentenceEmotions[emotion] = false;
    }

    if (!isCurrentlyActive) {
        sentenceEmotions[selected] = true;
    }

    // Update all emotion buttons
    document.querySelectorAll('.emotion-Btn').forEach(btn => {
        btn.classList.remove('is-active');
        btn.setAttribute('aria-pressed', 'false');
    });

    if (!isCurrentlyActive) {
        const activeBtnId = createdEmotions[selected]?.buttonId;
        if (activeBtnId) {
            const activeBtn = document.getElementById(activeBtnId);
            if (activeBtn) {
                activeBtn.classList.add('is-active');
                activeBtn.setAttribute('aria-pressed', 'true');
            }
        }
        // Announce to screen readers
        announceToScreenReader(`${selected} emotion applied to sentence`);
    } else {
        announceToScreenReader(`Emotion removed from sentence`);
    }

    const allWordButtons = document.querySelectorAll('.sentence-word');

    allWordButtons.forEach(wordButton => {
        wordButton.classList.forEach(clss => {
            if (clss.startsWith("emotion-")) {
                wordButton.classList.remove(clss);
            }
        });

        if (!isCurrentlyActive) {
            const cssClass = `emotion-${selected.toLowerCase()}`;
            wordButton.classList.add(cssClass);
        }
    });
}


// Event listeners for emotion buttons

for (const emotion in createdEmotions) {
    buttonId = createdEmotions[emotion].buttonId;
    emotionButton = document.getElementById(buttonId);
    emotionButton.addEventListener('click', () => {
        toggleEmotion(emotion);
    })
}

function disableEmotionButtons() {
    emotionButtons = document.querySelectorAll(".emotion-Btn");
    emotionButtons.forEach(btn => {
        btn.disabled = true;
    })
}

////////////* FUNCTIONS/////////////

// Audio cache for frequently used phrases
const audioCache = new Map();
const MAX_CACHE_SIZE = 50;

function getCacheKey(ssml) {
    // Use the SSML text as the cache key
    return btoa(encodeURIComponent(ssml)); // Base64 encode for safe key
}

function getCachedAudio(ssml) {
    const key = getCacheKey(ssml);
    return audioCache.get(key);
}

function setCachedAudio(ssml, audioData, marks) {
    const key = getCacheKey(ssml);

    // Implement LRU cache - remove oldest entry if at max size
    if (audioCache.size >= MAX_CACHE_SIZE) {
        const firstKey = audioCache.keys().next().value;
        audioCache.delete(firstKey);
    }

    audioCache.set(key, { audioData, marks, timestamp: Date.now() });
}

// Screen reader announcement helper
function announceToScreenReader(message) {
    const announcer = document.getElementById('sr-announcements');
    if (announcer) {
        announcer.textContent = message;
        // Clear after a short delay so repeated messages are announced
        setTimeout(() => {
            announcer.textContent = '';
        }, 1000);
    }
}

// User feedback functions
function showMessage(message, type = 'error') {
    const banner = document.createElement('div');
    banner.className = type === 'error' ? 'error-banner' : 'success-banner';
    banner.textContent = message;
    document.body.appendChild(banner);

    setTimeout(() => {
        banner.remove();
    }, 5000);
}

function showErrorMessage(message) {
    showMessage(message, 'error');
}

function showSuccessMessage(message) {
    showMessage(message, 'success');
}

async function speakSentence(sentence) {
    try {
        let audioData, marks;

        // Check cache first
        const cached = getCachedAudio(sentence);
        if (cached) {
            audioData = cached.audioData;
            marks = cached.marks;
        } else {
            // Fetch from API if not cached
            const response = await fetch('/api/synthesize', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ text: sentence })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || 'Failed to generate audio');
            }

            const data = await response.json();
            audioData = data.audio;
            marks = data.marks;

            // Cache the result for future use
            setCachedAudio(sentence, audioData, marks);
        }

        if (!marks || marks.length === 0) {
            console.warn('No speech marks returned, animations may not sync properly');
        }

        // Convert audio array back to Uint8Array
        const audioArray = new Uint8Array(audioData);
        const blob = new Blob([audioArray], { type: 'audio/mpeg' });
        const url = URL.createObjectURL(blob);

        const audioElement = new Audio(url);

        // Word Counters to avoid double animations of repeated words
        const wordCounters = {};

        // Animate each word
        marks.forEach((mark) => {
            setTimeout(() => {
                const normalizedMark = mark.value.trim().toUpperCase();

                const index = wordCounters[normalizedMark] || 0;

                const matchingWords = Array.from(document.querySelectorAll('.sentence-word')).filter(btn => btn.innerText.trim().toUpperCase() === normalizedMark);

                const btn = matchingWords[index];

                if (btn) {

                    const { emphasize, pitch, slowDown, speedUp } = btn.dataset;

                    const animation = {
                        targets: btn,
                        duration: 400,
                        easing: 'easeInOutBack',
                        direction: 'alternate',
                    };

                    switch (true) {
                        case emphasize === "true":
                            animation.translateY = -15;
                            break;

                        case pitch === "high":
                            animation.translateY = -15;
                            break;

                        case pitch === "low":
                            animation.translateY = 0;
                            break;

                        case slowDown === "true":
                            animation.translateY = -5;
                            break;

                        case speedUp === "true":
                            animation.translateY = -5;
                            break;

                        default:
                            animation.translateY = -5;
                            break;
                    }

                    anime(animation);
                }

                wordCounters[normalizedMark] = index + 1;
            }, mark.time);
        });

        await audioElement.play(); // Play it!

    } catch (error) {
        console.error('Error speaking sentence:', error);
        // Re-throw the error so it can be caught by the caller
        throw error;
    }
}

async function getSpeechMarks(text) {
    try {
        const res = await fetch('/api/speechMark', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        });

        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            console.error("Failed to fetch speech marks:", errorData.message);
            return [];
        }

        const json = await res.json();

        const { marks } = json;

        if (!marks) {
            console.error("Speech marks missing in response");
            return [];
        }

        return marks;
    } catch (error) {
        console.error("Error fetching speech marks:", error);
        return [];
    }
}


function buildSSMLFromSentence() {
    let ssml = "";

    const lastIndex = builtSentence.length - 1;
    const isQuestion = builtSentence[lastIndex]?.type === "questionMark";

    builtSentence.forEach((wordObj, index) => {
        if (wordObj.type === "questionMark") return;

        if (wordObj.type === "comma") {
            ssml += `<break time="500ms"/>`;
            return;
        }

        let wordText = wordObj.text;

        // apply function for each effect 
        for (const key in effectsConfig) {
            if (wordObj[key] && typeof effectsConfig[key].apply === "function") {
                wordText = effectsConfig[key].apply(wordText);
            }
        }

        // Apply Question effect 
        if (isQuestion && index === lastIndex - 1) {
            wordText = `<prosody pitch="high">${wordText}</prosody>`;
        }

        ssml += wordText + ' ';

        if (wordObj.pauseAfter) {
            ssml += `<break time="500ms"/>`;
        }

    });

    let prosodyAttributes = [];

    // Apply Sentence emotions 
    for (const emotion in sentenceEmotions) {
        if (sentenceEmotions[emotion]) {

            const effects = createdEmotions[emotion].effects;

            for (const effect in effects) {

                if (effects[effect] && effectsConfig[effect]?.prosody) {
                    prosodyAttributes.push(effectsConfig[effect].prosody);
                }
            }
        }
    }

    if (prosodyAttributes.length > 0) {
        ssml = `<prosody ${prosodyAttributes.join(" ")}>${ssml}</prosody>`;
    }

    ssml = '<speak>' + ssml + '</speak>';
    return ssml.trim();
}

function updateCurrentSentenceDisplay() {
    const sentenceWordsDiv = document.getElementById('sentenceWords');

    // Clear previous display
    sentenceWordsDiv.innerHTML = '';

    // Rebuild sentence from builtSentence array
    builtSentence.forEach((wordObj, index) => {
        // Create word buttons
        const wordButton = document.createElement('button');
        wordButton.classList.add('sentence-word');
        wordButton.setAttribute('role', 'listitem');
        wordButton.setAttribute('aria-label', `Word: ${wordObj.text}. Click to edit effects.`);
        wordButton.innerText = wordObj.text;

        // Pass information on effects 
        wordButton.dataset.emphasize = wordObj.emphasize;
        wordButton.dataset.slowDown = wordObj.slowDown;
        wordButton.dataset.speedUp = wordObj.speedUp;
        wordButton.dataset.pitchHigh = wordObj.pitchHigh;
        wordButton.dataset.pitchLow = wordObj.pitchLow;

        // Add effects visual cues
        for (const key in effectsConfig) {
            wordButton.classList.remove(`${key}-effect`);

            if (wordObj[key]) {
                wordButton.classList.add(`${key}-effect`);
            }
        }

        // Add click event
        wordButton.addEventListener('click', (event) => {
            event.stopPropagation();
            showWordPopup(event, index);
        });


        // Create a small container for each word button
        const wordContainer = document.createElement('div');
        wordContainer.classList.add('word-container');
        wordContainer.appendChild(wordButton);

        if (wordObj.pauseAfter) {
            const commabutton = document.createElement("button");
            commabutton.classList.add('sentence-word');
            commabutton.innerText = ",";
            commabutton.disabled = true;
            wordContainer.appendChild(commabutton);

        }

        sentenceWordsDiv.appendChild(wordContainer);



    });

    if (builtSentence.length === 0) {
        disableEmotionButtons();
    } else {
        emotionButtons = document.querySelectorAll(".emotion-Btn");
        emotionButtons.forEach(btn => {
            btn.disabled = false;
        })

    }

}

// Disable placeholder animation

let placeholderShown = true;

document.addEventListener("click", () => {
    if (placeholderShown) {
        const currentTypedEl = document.getElementById("currentTypedWord");
        currentTypedEl.classList.remove("typed-word-placeholder");
        currentTypedEl.removeAttribute("data-placeholder");
        placeholderShown = false;
    }

});

////////////* KEYBOARD NAVIGATION /////////////

// Physical keyboard support for typing and navigation
document.addEventListener('keydown', (e) => {
    // Don't interfere with input fields or textareas
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        return;
    }

    // Letter keys (A-Z) - add to current word
    if (e.key.match(/^[a-zA-Z]$/)) {
        e.preventDefault();
        currentTypedWord += e.key.toUpperCase();
        updateCurrentTypedWord();

        // Remove placeholder on first keypress
        if (placeholderShown) {
            const currentTypedEl = document.getElementById("currentTypedWord");
            currentTypedEl.classList.remove("typed-word-placeholder");
            currentTypedEl.removeAttribute("data-placeholder");
            placeholderShown = false;
        }
    }

    // Punctuation keys
    const punctuationMap = {
        '.': '.',
        '!': '!',
        '?': '?',
        ',': ','
    };

    if (punctuationMap[e.key]) {
        e.preventDefault();
        const punctuation = punctuationMap[e.key];

        // Add current word if exists
        if (currentTypedWord.trim()) {
            addWordToSentence(currentTypedWord.trim(), false);
            currentTypedWord = "";
        }

        // Add punctuation
        addWordToSentence(punctuation, false);
        updateCurrentTypedWord();
    }

    // Space bar - add word to sentence
    if (e.key === ' ') {
        e.preventDefault();
        if (currentTypedWord.trim() !== "") {
            document.getElementById('spaceBtn').click();
        }
    }

    // Enter key - play sentence
    if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('playBtn').click();
    }

    // Backspace - delete last character or word
    if (e.key === 'Backspace') {
        e.preventDefault();
        if (currentTypedWord.length > 0) {
            currentTypedWord = currentTypedWord.slice(0, -1);
            updateCurrentTypedWord();
        } else if (builtSentence.length > 0) {
            builtSentence.pop();
            updateCurrentSentenceDisplay();
        }
    }

    // Escape - close popup
    if (e.key === 'Escape') {
        e.preventDefault();
        hideWordPopup();
    }

    // Tab - navigate through sentence words
    if (e.key === 'Tab') {
        const words = Array.from(document.querySelectorAll('.sentence-word:not([disabled])'));
        if (words.length === 0) return;

        e.preventDefault();

        const currentFocus = document.activeElement;
        const currentIndex = words.indexOf(currentFocus);

        let nextIndex;
        if (e.shiftKey) {
            // Shift+Tab - go backwards
            nextIndex = currentIndex <= 0 ? words.length - 1 : currentIndex - 1;
        } else {
            // Tab - go forwards
            nextIndex = currentIndex >= words.length - 1 ? 0 : currentIndex + 1;
        }

        words[nextIndex].focus();
    }

    // Arrow keys for word navigation when a word is focused
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const words = Array.from(document.querySelectorAll('.sentence-word:not([disabled])'));
        if (words.length === 0) return;

        const currentFocus = document.activeElement;
        if (!currentFocus.classList.contains('sentence-word')) return;

        e.preventDefault();

        const currentIndex = words.indexOf(currentFocus);
        let nextIndex;

        if (e.key === 'ArrowLeft') {
            nextIndex = currentIndex <= 0 ? words.length - 1 : currentIndex - 1;
        } else {
            nextIndex = currentIndex >= words.length - 1 ? 0 : currentIndex + 1;
        }

        words[nextIndex].focus();
    }

    // Number keys for quick emotion selection (1-4)
    if (e.key >= '1' && e.key <= '4') {
        e.preventDefault();
        const emotions = ['Relaxed', 'Excited', 'Sad', 'Angry'];
        const emotion = emotions[parseInt(e.key) - 1];
        if (builtSentence.length > 0) {
            toggleEmotion(emotion);
        }
    }
});




