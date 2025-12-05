// Background service worker for Google Meet Recorder extension

const EXTENSION_ID = chrome.runtime.id;
const API_BASE_URL = 'http://localhost:3000'; // Update for production

// Store active recording sessions
const activeRecordings = new Map();

// Handle extension installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('Google Meet Recorder extension installed');
});

// Handle messages from content script and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message);

  switch (message.type) {
    case 'START_RECORDING':
      handleStartRecording(message, sender, sendResponse);
      return true; // Keep message channel open for async response

    case 'STOP_RECORDING':
      handleStopRecording(message, sender, sendResponse);
      return true;

    case 'GET_RECORDING_STATUS':
      sendResponse({ isRecording: activeRecordings.has(sender.tab?.id) });
      return true;

    case 'CHECK_AUTH':
      handleCheckAuth(sendResponse);
      return true;

    default:
      console.log('Unknown message type:', message.type);
  }
});

// Handle tab updates to detect Google Meet pages
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url?.includes('meet.google.com')) {
    // Inject content script if not already injected
    chrome.scripting.executeScript({
      target: { tabId },
      files: ['content-script.js']
    }).catch(err => console.log('Content script already injected or error:', err));
  }
});

// Handle tab removal to cleanup recordings
chrome.tabs.onRemoved.addListener((tabId) => {
  if (activeRecordings.has(tabId)) {
    const recording = activeRecordings.get(tabId);
    if (recording.stream) {
      recording.stream.getTracks().forEach(track => track.stop());
    }
    if (recording.websocket) {
      recording.websocket.close();
    }
    activeRecordings.delete(tabId);
    console.log(`Cleaned up recording for tab ${tabId}`);
  }
});

async function handleStartRecording(message, sender, sendResponse) {
  const tabId = sender.tab?.id;
  if (!tabId) {
    sendResponse({ success: false, error: 'No tab ID' });
    return;
  }

  try {
    // Check if already recording
    if (activeRecordings.has(tabId)) {
      sendResponse({ success: false, error: 'Already recording' });
      return;
    }

    // Request tab capture permission
    const streamId = await chrome.tabCapture.capture({
      audio: true,
      video: false,
    });

    if (!streamId) {
      sendResponse({ success: false, error: 'Tab capture permission denied' });
      return;
    }

    // Create audio context and processor
    const audioContext = new AudioContext();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        mandatory: {
          chromeMediaSource: 'tab',
          chromeMediaSourceId: streamId
        }
      }
    });

    // Set up WebSocket connection to backend
    const wsUrl = `${API_BASE_URL.replace('http', 'ws')}/api/transcribe?meetingId=${message.meetingId}`;
    const websocket = new WebSocket(wsUrl);

    websocket.onopen = () => {
      console.log('WebSocket connected for transcription');

      // Set up audio processing
      const source = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(4096, 1, 1);

      processor.onaudioprocess = (event) => {
        if (websocket.readyState === WebSocket.OPEN) {
          const inputBuffer = event.inputBuffer;
          const audioData = inputBuffer.getChannelData(0);

          // Convert to 16-bit PCM
          const pcmData = new Int16Array(audioData.length);
          for (let i = 0; i < audioData.length; i++) {
            pcmData[i] = Math.max(-32768, Math.min(32767, audioData[i] * 32768));
          }

          // Send audio data as base64
          const base64Audio = btoa(String.fromCharCode(...new Uint8Array(pcmData.buffer)));
          websocket.send(JSON.stringify({
            type: 'audio',
            audio: base64Audio,
            timestamp: Date.now()
          }));
        }
      };

      source.connect(processor);
      processor.connect(audioContext.destination);

      // Store recording session
      activeRecordings.set(tabId, {
        stream,
        websocket,
        audioContext,
        processor,
        source,
        meetingId: message.meetingId
      });

      // Notify content script that recording started
      chrome.tabs.sendMessage(tabId, {
        type: 'RECORDING_STARTED',
        meetingId: message.meetingId
      });

      sendResponse({ success: true });
    };

    websocket.onerror = (error) => {
      console.error('WebSocket error:', error);
      cleanupRecording(tabId);
      sendResponse({ success: false, error: 'WebSocket connection failed' });
    };

    websocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'transcript') {
        // Forward transcript to content script
        chrome.tabs.sendMessage(tabId, {
          type: 'TRANSCRIPT_UPDATE',
          transcript: data.data
        });
      }
    };

  } catch (error) {
    console.error('Error starting recording:', error);
    sendResponse({ success: false, error: error.message });
  }
}

async function handleStopRecording(message, sender, sendResponse) {
  const tabId = sender.tab?.id;
  if (!tabId || !activeRecordings.has(tabId)) {
    sendResponse({ success: false, error: 'No active recording' });
    return;
  }

  try {
    const recording = activeRecordings.get(tabId);

    // Stop WebSocket
    if (recording.websocket) {
      recording.websocket.send(JSON.stringify({ type: 'stop' }));
      recording.websocket.close();
    }

    // Stop media stream
    if (recording.stream) {
      recording.stream.getTracks().forEach(track => track.stop());
    }

    // Close audio context
    if (recording.audioContext) {
      recording.audioContext.close();
    }

    // Notify backend to end meeting
    await fetch(`${API_BASE_URL}/api/meetings/end`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ meetingId: recording.meetingId })
    });

    // Notify content script
    chrome.tabs.sendMessage(tabId, { type: 'RECORDING_STOPPED' });

    // Cleanup
    activeRecordings.delete(tabId);
    sendResponse({ success: true });

  } catch (error) {
    console.error('Error stopping recording:', error);
    sendResponse({ success: false, error: error.message });
  }
}

async function handleCheckAuth(sendResponse) {
  try {
    // Check if user is authenticated by making a request to the backend
    const response = await fetch(`${API_BASE_URL}/api/auth/check`, {
      credentials: 'include'
    });

    if (response.ok) {
      const data = await response.json();
      sendResponse({ authenticated: true, user: data.user });
    } else {
      sendResponse({ authenticated: false });
    }
  } catch (error) {
    console.error('Auth check failed:', error);
    sendResponse({ authenticated: false });
  }
}

function cleanupRecording(tabId) {
  if (activeRecordings.has(tabId)) {
    const recording = activeRecordings.get(tabId);
    if (recording.stream) {
      recording.stream.getTracks().forEach(track => track.stop());
    }
    if (recording.websocket) {
      recording.websocket.close();
    }
    if (recording.audioContext) {
      recording.audioContext.close();
    }
    activeRecordings.delete(tabId);
  }
}
