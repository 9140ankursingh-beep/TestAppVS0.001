// Content script for Google Meet pages

let isRecording = false;
let currentMeetingId = null;
let recorderButton = null;
let transcriptPanel = null;

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}

function initialize() {
  console.log('Google Meet Recorder content script loaded');

  // Wait for Meet interface to load
  waitForMeetInterface().then(() => {
    createRecorderUI();
    setupMessageListener();
  });
}

function waitForMeetInterface() {
  return new Promise((resolve) => {
    const checkForInterface = () => {
      // Look for common Meet UI elements
      const meetContainer = document.querySelector('[data-meeting-code]');
      const hangupButton = document.querySelector('[aria-label*="Hang up"], [aria-label*="Leave call"]');

      if (meetContainer || hangupButton) {
        resolve();
      } else {
        setTimeout(checkForInterface, 1000);
      }
    };
    checkForInterface();
  });
}

function createRecorderUI() {
  // Create recorder button
  recorderButton = document.createElement('div');
  recorderButton.id = 'meet-recorder-button';
  recorderButton.innerHTML = `
    <div style="
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 10000;
      background: white;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      padding: 12px;
      font-family: 'Google Sans', Roboto, sans-serif;
      font-size: 14px;
      color: #202124;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 8px;
      border: 1px solid #dadce0;
    ">
      <div id="recorder-icon" style="width: 20px; height: 20px; background: #ea4335; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
          <circle cx="12" cy="12" r="6"/>
        </svg>
      </div>
      <span id="recorder-text">Start Recording</span>
    </div>
  `;

  // Create transcript panel (initially hidden)
  transcriptPanel = document.createElement('div');
  transcriptPanel.id = 'meet-transcript-panel';
  transcriptPanel.innerHTML = `
    <div style="
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: 350px;
      height: 400px;
      background: white;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 9999;
      display: none;
      flex-direction: column;
      border: 1px solid #dadce0;
    ">
      <div style="
        padding: 16px;
        border-bottom: 1px solid #dadce0;
        display: flex;
        justify-content: space-between;
        align-items: center;
      ">
        <h3 style="margin: 0; font-size: 16px; font-weight: 500;">Live Transcript</h3>
        <button id="close-transcript" style="
          background: none;
          border: none;
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
        ">✕</button>
      </div>
      <div id="transcript-content" style="
        flex: 1;
        padding: 16px;
        overflow-y: auto;
        font-size: 14px;
        line-height: 1.4;
      "></div>
    </div>
  `;

  document.body.appendChild(recorderButton);
  document.body.appendChild(transcriptPanel);

  // Add event listeners
  recorderButton.addEventListener('click', toggleRecording);
  document.getElementById('close-transcript').addEventListener('click', () => {
    transcriptPanel.style.display = 'none';
  });

  // Check recording status
  chrome.runtime.sendMessage({ type: 'GET_RECORDING_STATUS' }, (response) => {
    if (response.isRecording) {
      setRecordingState(true);
    }
  });
}

function setupMessageListener() {
  chrome.runtime.onMessage.addListener((message) => {
    console.log('Content script received message:', message);

    switch (message.type) {
      case 'RECORDING_STARTED':
        setRecordingState(true);
        transcriptPanel.style.display = 'flex';
        break;

      case 'RECORDING_STOPPED':
        setRecordingState(false);
        break;

      case 'TRANSCRIPT_UPDATE':
        updateTranscript(message.transcript);
        break;
    }
  });
}

function toggleRecording() {
  if (isRecording) {
    stopRecording();
  } else {
    startRecording();
  }
}

function startRecording() {
  // Get meeting ID from URL or generate one
  const urlParams = new URLSearchParams(window.location.search);
  const meetingCode = urlParams.get('meetingCode') || document.querySelector('[data-meeting-code]')?.getAttribute('data-meeting-code');

  chrome.runtime.sendMessage({
    type: 'START_RECORDING',
    meetingId: meetingCode || `meet_${Date.now()}`
  }, (response) => {
    if (response.success) {
      currentMeetingId = response.meetingId;
      setRecordingState(true);
      transcriptPanel.style.display = 'flex';
    } else {
      alert('Failed to start recording: ' + response.error);
    }
  });
}

function stopRecording() {
  chrome.runtime.sendMessage({
    type: 'STOP_RECORDING'
  }, (response) => {
    if (response.success) {
      setRecordingState(false);
    } else {
      alert('Failed to stop recording: ' + response.error);
    }
  });
}

function setRecordingState(recording) {
  isRecording = recording;
  const icon = document.getElementById('recorder-icon');
  const text = document.getElementById('recorder-text');

  if (recording) {
    recorderButton.style.background = '#f8f9fa';
    recorderButton.style.borderColor = '#ea4335';
    icon.style.background = '#ea4335';
    icon.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
        <rect x="6" y="6" width="12" height="12"/>
      </svg>
    `;
    text.textContent = 'Stop Recording';
  } else {
    recorderButton.style.background = 'white';
    recorderButton.style.borderColor = '#dadce0';
    icon.style.background = '#ea4335';
    icon.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
        <circle cx="12" cy="12" r="6"/>
      </svg>
    `;
    text.textContent = 'Start Recording';
  }
}

function updateTranscript(transcript) {
  const content = document.getElementById('transcript-content');
  if (content && transcript) {
    const transcriptElement = document.createElement('div');
    transcriptElement.style.marginBottom = '8px';
    transcriptElement.style.padding = '8px';
    transcriptElement.style.background = '#f8f9fa';
    transcriptElement.style.borderRadius = '4px';

    const time = new Date(transcript.timestamp).toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

    transcriptElement.innerHTML = `
      <div style="font-size: 12px; color: #5f6368; margin-bottom: 4px;">${time}</div>
      <div>${transcript.text}</div>
      ${transcript.speaker ? `<div style="font-size: 12px; color: #5f6368;">Speaker: ${transcript.speaker}</div>` : ''}
    `;

    content.appendChild(transcriptElement);
    content.scrollTop = content.scrollHeight;
  }
}

// Handle page unload to cleanup
window.addEventListener('beforeunload', () => {
  if (isRecording) {
    chrome.runtime.sendMessage({ type: 'STOP_RECORDING' });
  }
});
