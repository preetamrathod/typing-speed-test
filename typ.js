// Wait for the createModule function (from c_logic.js) to be available
createModule().then(Module => {
  // --- WASM functions wrapped for easy use ---
  // We use cwrap to create a user-friendly JS function from the C function
  const wasm_calculate_results = Module.cwrap(
    'calculate_results', // C function name
    'string',            // Return type (will be a C-string pointer, but cwrap handles conversion)
    ['string', 'string', 'number'] // Argument types
  );

  // Note: We don't wrap free_result_string as it's simpler to call directly
  // with the pointer if we handle the result as a pointer.
  
  // Let's re-wrap to handle memory manually, which is safer.
  const wasm_calc_ptr = Module.cwrap(
    'calculate_results', 
    'number', // Return type is a pointer (number)
    ['string', 'string', 'number'] // Argument types
  );

  const wasm_free_str = Module.cwrap(
    'free_result_string',
    null,      // No return type
    ['number'] // Argument is a pointer (number)
  );


  // --- Application State ---
  let currentParagraph = '';
  let timeLeft = 60;
  let timerInterval = null;
  let testStarted = false;
  let startTime = null;

  // Paragraphs moved from the Python backend
  const paragraphs = [
    "It was difficult to explain to them how the diagnosis of certain death had actually given him life. While everyone around him was in tears and upset, he actually felt more at ease. The doctor said it would be less than a year. That gave him a year to live, something he failed to do with his daily drudgery of a routine that had passed as life until then.",
    "Technology has transformed the way we live and work. Communication happens instantly across vast distances. Information flows freely through digital networks. The future holds endless possibilities for innovation and growth.something he failed to do with his daily drudgery of a routine that had passed as life until then.",
    "Mountains rise majestically against the clear blue sky. Rivers carve their paths through ancient valleys. Forests whisper secrets in the gentle breeze. Nature's beauty surrounds us in countless forms, waiting to be discovered. The future holds endless possibilities for innovation and growth.",
    "Throughout history, civilizations have risen and fallen like waves upon the shore. Each left behind fragments of their existence: crumbling monuments, forgotten languages, and stories passed down through generations. Archaeologists piece together these remnants, The future holds endless possibilities for innovation and growth. "
  ];

  // --- Functions ---
  
  function loadParagraph() {
    // No fetch needed, just pick from the local array
    currentParagraph = paragraphs[Math.floor(Math.random() * paragraphs.length)];
    document.getElementById('para').innerText = currentParagraph;
  }

  let bestWPM = localStorage.getItem('hw') || 0;
  document.getElementById('hw').innerText = bestWPM;

  function calculate() {
    clearInterval(timerInterval);
    document.getElementById('typed').disabled = true;

    const typed = document.getElementById('typed').value;
    const actualTime = Math.floor((Date.now() - startTime) / 1000);

    // --- Call WebAssembly ---
    let result_json;
    let result_ptr = 0;
    try {
        // 1. Call the C function. This returns a pointer (number) to the JSON string in WASM memory.
        result_ptr = wasm_calc_ptr(typed, currentParagraph, actualTime);
        
        // 2. Convert the C-string pointer to a JS string.
        result_json = Module.UTF8ToString(result_ptr);

    } catch (e) {
        console.error("Error calling WASM function:", e);
        return;
    } finally {
        // 3. Free the memory in the WASM heap that was allocated by C.
        if (result_ptr !== 0) {
            wasm_free_str(result_ptr);
        }
    }
    
    // 4. Parse the JSON string and update the UI
    try {
        const data = JSON.parse(result_json);

        document.getElementById('acc').innerText = `${data.accuracy.toFixed(2)}%`;
        document.getElementById('wpm').innerText = data.wpm.toFixed(2);
        document.getElementById('err').innerText = data.errors;

        if (data.wpm > bestWPM) {
            bestWPM = data.wpm.toFixed(2);
            localStorage.setItem('hw', bestWPM);
            document.getElementById('hw').innerText = bestWPM;
        }

        document.getElementById('resultPopup').style.display = 'flex';
        const okb = document.getElementById('okBtn');
        okb.addEventListener('click', () => {
            document.getElementById('resultPopup').style.display = 'none';
        });

    } catch (e) {
        console.error("Failed to parse JSON from WASM:", e, "Raw output:", result_json);
    }
  }

  // --- Event Listeners ---

  document.getElementById('typed').addEventListener('input', function (e) {
    const typed = e.target.value;
    const target = currentParagraph;

    let highlightedText = '';
    for (let i = 0; i < target.length; i++) {
      if (i < typed.length) {
        if (typed[i] === target[i]) {
          highlightedText += `<span class="correct">${target[i]}</span>`;
        } else {
          highlightedText += `<span class="wrong">${target[i]}</span>`;
        }
      } else if (i === typed.length) {
        highlightedText += `<span class="cursor"></span>${target[i]}`;
      } else {
        highlightedText += target[i];
      }
    }
    // Handle cursor at the end
    if (typed.length >= target.length) {
         highlightedText = '';
         for (let i = 0; i < typed.length; i++) {
            if (i < target.length) {
                if (typed[i] === target[i]) {
                    highlightedText += `<span class="correct">${target[i]}</span>`;
                } else {
                    highlightedText += `<span class="wrong">${target[i]}</span>`;
                }
            } else {
                // Show extra characters as wrong
                highlightedText += `<span class="wrong">${typed[i]}</span>`;
            }
         }
         highlightedText += `<span class="cursor"></span>`;
    }


    document.getElementById('para').innerHTML = highlightedText;

    if (!testStarted) {
      testStarted = true;
      startTime = Date.now();
      startTimer();
    }
  });

  function startTimer() {
    const timerDisplay = document.getElementById('timerr');

    timerInterval = setInterval(() => {
      timeLeft--;
      timerDisplay.innerText = timeLeft + 's';

      if (timeLeft <= 10) {
        timerDisplay.style.color = '#f44336';
      } else if (timeLeft <= 30) {
        timerDisplay.style.color = '#ff9800';
      }

      if (timeLeft <= 0) {
        clearInterval(timerInterval);
        document.getElementById('typed').disabled = true;
        calculate();
      }
    }, 1000);
  }

  document.getElementById('rbt').addEventListener('click', () => {
    location.reload();
  });

  // Initial paragraph load
  loadParagraph();
});