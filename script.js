const apiKeyInput = document.getElementById('apiKey');
const themeToggle = document.getElementById('themeToggle');
const genZModeToggle = document.getElementById('genZMode');
const generateBtn = document.getElementById('generateBtn');
const loadingState = document.getElementById('loadingState');
const resultsSection = document.getElementById('resultsSection');
const noteInput = document.getElementById('noteInput');
const imageUpload = document.getElementById('imageUpload');
const dropZone = document.getElementById('dropZone');
const imagePreview = document.getElementById('imagePreview');
const imagePreviewContainer = document.getElementById('imagePreviewContainer');
const ocrStatus = document.getElementById('ocrStatus');

// State
let showingResults = false;
let currentFlashcardIndex = 0;
let flashcardsData = [];
let quizData = [];
let quizScore = 0;

// --- Theme Toggle ---
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeToggle.textContent = isDark ? '☀️' : '🌙';
});

// --- Tab Switching ---
const tabs = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));

        tab.classList.add('active');
        document.getElementById(`${tab.dataset.tab}Tab`).classList.add('active');
    });
});

// --- Input Mode Switching ---
const modeBtns = document.querySelectorAll('.mode-btn');
const textInputArea = document.getElementById('textInputArea');
const imageInputArea = document.getElementById('imageInputArea');

modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        modeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        if (btn.dataset.mode === 'text') {
            textInputArea.classList.remove('hidden');
            imageInputArea.classList.add('hidden');
        } else {
            textInputArea.classList.add('hidden');
            imageInputArea.classList.remove('hidden');
        }
    });
});

// --- Image Upload & OCR ---
dropZone.addEventListener('click', () => imageUpload.click());

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.style.borderColor = 'var(--primary-color)';
});

dropZone.addEventListener('dragleave', () => {
    dropZone.style.borderColor = 'var(--border-color)';
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.style.borderColor = 'var(--border-color)';
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        handleImage(file);
    }
});

imageUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handleImage(file);
});

const clearImageBtn = document.getElementById('clearImageBtn');

function handleImage(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        imagePreview.src = e.target.result;
        imagePreviewContainer.classList.remove('hidden');
        performOCR(file);
    };
    reader.readAsDataURL(file);
}

clearImageBtn.addEventListener('click', () => {
    imageUpload.value = '';
    imagePreview.src = '';
    imagePreviewContainer.classList.add('hidden');
    noteInput.value = '';
});

async function performOCR(file) {
    ocrStatus.textContent = "Scanning text... ⏳";
    try {
        const result = await Tesseract.recognize(
            file,
            'eng',
            { logger: m => console.log(m) }
        );
        noteInput.value = result.data.text;
        ocrStatus.textContent = "Text extracted! ✨";
        // Switch back to text view to show result
        setTimeout(() => {
            modeBtns[0].click(); // Click "Paste Text" button
        }, 1000);
    } catch (error) {
        console.error(error);
        ocrStatus.textContent = "OCR Failed ❌";
    }
}

// --- Generate Content ---
generateBtn.addEventListener('click', async () => {
    const text = noteInput.value.trim();
    const apiKey = apiKeyInput.value.trim();
    const isGenZ = genZModeToggle.checked;

    if (!text) {
        alert("Please enter some notes or upload an image first!");
        return;
    }
    if (!apiKey) {
        alert("Please enter a Google Gemini API Key!");
        return;
    }

    loadingState.classList.remove('hidden');
    resultsSection.classList.add('hidden');
    generateBtn.disabled = true;

    try {
        const data = await fetchGeminiContent(text, apiKey, isGenZ);
        if (data) {
            renderResults(data);
            loadingState.classList.add('hidden');
            resultsSection.classList.remove('hidden');
        }
    } catch (error) {
        console.error(error);
        alert("Failed to generate content. Check console for details.");
        loadingState.classList.add('hidden');
    }
    generateBtn.disabled = false;
});

async function fetchGeminiContent(text, apiKey, isGenZ) {
    const promptStyle = isGenZ
        ? "Use Gen Z slang (no cap, fr, bet, slay, etc.) and lots of emojis. Keep it fun and chaotic but educational."
        : "Use clear, concise academic language. Professional but accessible.";

    const prompt = `
        You are an AI study assistant. Analyze the following notes:
        "${text}"

        ${promptStyle}
        
        Generate a JSON object with the following structure:
        {
            "summary": "A markdown formatted summary of about 100-150 words.",
            "flashcards": [
                {"front": "Question/Concept", "back": "Answer/Definition"},
                ... (6-8 cards)
            ],
            "quiz": [
                {
                    "question": "Question text?",
                    "options": ["Option A", "Option B", "Option C", "Option D"],
                    "correctIndex": 0 (0-3)
                },
                ... (4-5 questions)
            ]
        }
    `;

    // Use gemini-2.5-flash which is faster and currently supported
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    response_mime_type: "application/json"
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error.message || `HTTP Error: ${response.status}`);
        }

        const data = await response.json();
        const rawText = data.candidates[0].content.parts[0].text;

        // More robust JSON extraction to handle markdown wrappers or extra text
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error("Could not find valid JSON in the response.");
        }
        
        return JSON.parse(jsonMatch[0]);
    } catch (error) {
        console.error("Gemini API Error:", error);
        alert(`Error: ${error.message}\n\nCheck your API Key and internet connection.`);
        throw error;
    }
}


function renderResults(data) {
    // 1. Summary
    document.getElementById('summaryContent').innerHTML = marked.parse(data.summary);

    // 2. Flashcards
    flashcardsData = data.flashcards;
    currentFlashcardIndex = 0;
    updateFlashcardUI();

    // 3. Quiz
    quizData = data.quiz;
    renderQuiz();
}

// --- Flashcard Logic ---
const cardFace = document.querySelector('.flashcard');
const cardFront = document.getElementById('cardFrontText');
const cardBack = document.getElementById('cardBackText');
const cardCount = document.getElementById('cardCount');
const prevCardBtn = document.getElementById('prevCard');
const nextCardBtn = document.getElementById('nextCard');

cardFace.addEventListener('click', () => {
    cardFace.classList.toggle('flipped');
});

prevCardBtn.addEventListener('click', () => {
    if (currentFlashcardIndex > 0) {
        cardFace.classList.remove('flipped');
        setTimeout(() => {
            currentFlashcardIndex--;
            updateFlashcardUI();
        }, 300);
    }
});

nextCardBtn.addEventListener('click', () => {
    if (currentFlashcardIndex < flashcardsData.length - 1) {
        cardFace.classList.remove('flipped');
        setTimeout(() => {
            currentFlashcardIndex++;
            updateFlashcardUI();
        }, 300);
    }
});

function updateFlashcardUI() {
    cardFront.textContent = flashcardsData[currentFlashcardIndex].front;
    cardBack.textContent = flashcardsData[currentFlashcardIndex].back;
    cardCount.textContent = `${currentFlashcardIndex + 1} / ${flashcardsData.length}`;
}

// --- Quiz Logic ---
let answeredCount = 0;

function renderQuiz() {
    const quizContainer = document.getElementById('quizContainer');
    const resultDiv = document.getElementById('quizResult');

    quizContainer.innerHTML = '';
    resultDiv.classList.add('hidden');

    quizScore = 0;
    answeredCount = 0;

    quizData.forEach((q, index) => {
        const qEl = document.createElement('div');
        qEl.className = 'quiz-item';

        let optionsHtml = '';
        q.options.forEach((opt, i) => {
            // Escape quotes to prevent HTML breaking
            const safeOpt = opt.replace(/"/g, '&quot;');
            optionsHtml += `<button class="quiz-option" onclick="checkAnswer(${index}, ${i}, this)">${safeOpt}</button>`;
        });

        qEl.innerHTML = `
            <div class="quiz-question">${index + 1}. ${q.question}</div>
            <div class="quiz-options">${optionsHtml}</div>
        `;
        quizContainer.appendChild(qEl);
    });
}

window.checkAnswer = function (qIndex, optIndex, btnElement) {
    const questionData = quizData[qIndex];
    if (btnElement.disabled) return; // Prevent double clicks

    const parent = btnElement.parentElement;
    const allOptions = parent.querySelectorAll('.quiz-option');

    // Disable all options for this question
    allOptions.forEach(btn => btn.disabled = true);

    if (optIndex === questionData.correctIndex) {
        btnElement.classList.add('correct');
        quizScore++;
    } else {
        btnElement.classList.add('incorrect');
        // Highlight correct answer
        allOptions[questionData.correctIndex].classList.add('correct');
    }

    answeredCount++;
    if (answeredCount === quizData.length) {
        showQuizResult();
    }
}

function showQuizResult() {
    const resultDiv = document.getElementById('quizResult');
    document.getElementById('scoreVal').textContent = quizScore;
    document.getElementById('totalVal').textContent = quizData.length;
    resultDiv.classList.remove('hidden');
}

document.getElementById('resetQuizBtn').addEventListener('click', () => {
    renderQuiz();
    document.getElementById('quizResult').classList.add('hidden');
});
