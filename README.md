# QuickCrux ⚡

QuickCrux is a smart study companion that turns your messy notes into powerful study materials instantly.

## Features

- **Summarizer**: Converts long notes into a concise bulleted list.
- **Flashcards**: Automatically generates flashcards for active recall.
- **Quiz Mode**: Creates a multiple-choice quiz to test your knowledge.
- **OCR Support**: Upload images of handwritten notes to extract text.
- **Gen Z Mode**: Toggle for a fun, slang-filled summary style.
- **Dark Mode**: Easy on the eyes for late-night study sessions.

## How to Run

1.  **Get a Gemini API Key**:
    -   Go to [Google AI Studio](https://aistudio.google.com/).
    -   Create an API key (it's free!).

2.  **Run Locally**:
    You can open `index.html` directly in your browser, but for better performance (especially with Tesseract OCR), it's recommended to use a local server.

    Using Python:
    ```bash
    python -m http.server 8000
    # Open http://localhost:8000
    ```

    Using Node.js (http-server):
    ```bash
    npx http-server -p 8080
    # Open http://localhost:8080
    ```

    Or simply using VS Code "Live Server" extension.

3.  **Usage**:
    -   Paste your notes or upload an image.
    -   Enter your API Key in the top right.
    -   Click "Generate".

## Deployment

To deploy this app, simply upload the files (`index.html`, `style.css`, `script.js`) to any static hosting service like:
-   **Vercel**: Import the repository or drag-and-drop the folder.
-   **Netlify**: Drag-and-drop the folder.
-   **GitHub Pages**: Push to a repository and enable Pages.

## Tech Stack

-   **HTML5, CSS3, JavaScript (ES6+)**
-   **Tesseract.js** for OCR
-   **Markdown** rendering with marked.js
-   **Google Gemini API** for content generation
