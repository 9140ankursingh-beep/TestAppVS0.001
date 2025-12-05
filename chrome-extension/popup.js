// Popup script for Google Meet Recorder extension

const API_BASE_URL = 'http://localhost:3000'; // Update for production
let currentUser = null;
let isRecording = false;
let currentMeetingId = null;

// DOM elements
const loading = document.getElementById('loading');
const content = document.getElementById('content');
const authSection = document.getElementById('auth-section');
const meetingSection = document.getElementById('meeting-section');
const statusText = document.getElementById('status-text');
const authBtn = document.getElementById('auth-btn');
const recordBtn = document.getElementById('record-btn');
const stopBtn = document.getElementById('stop-btn');
const viewBtn = document.getElementById('view-btn');
const openDashboardBtn = document.getElementById('open-dashboard');
const settingsBtn = document.getElementById('settings');
const helpBtn = document.getElementById('help');

// Initialize popup
document.addEventListener('DOMContentLoaded', initialize);

async function initialize() {
  try {
    // Check authentication status
    await checkAuthStatus();

    // Check if we're on a Meet page
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const isMeetPage = tab.url?.includes('meet.google.com');

    if (isMeetPage) {
      meetingSection.classList.remove('hidden');
      await checkRecordingStatus(tab.id);
    }

    // Show content
    loading.classList.add('hidden');
    content.classList.remove('hidden');

  } catch (error) {
    console.error('Error initializing popup:', error);
    showError('Failed to initialize extension');
  }
}

async function checkAuthStatus() {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'CHECK_AUTH' });

    if (response.authenticated && response.user) {
      currentUser = response.user;
      updateAuthUI(true);
    } else {
      updateAuthUI(false);
    }
  } catch (error) {
    console.error('Error checking auth:', error);
    updateAuthUI(false);
  }
}

function updateAuthUI(authenticated) {
  if (authenticated && currentUser) {
    document.getElementById('user-name').textContent = currentUser.user_metadata?.full_name || 'User';
    document.getElementById('user-email').textContent = currentUser.email;
    document.getElementById('user-avatar').textContent = (currentUser.user_metadata?.full_name || 'U').charAt(0).toUpperCase();
    authBtn.textContent = 'Sign Out';
    authBtn.className = 'btn btn-outline';
  } else {
    document.getElementById('user-name').textContent = 'Not signed in';
    document.getElementById('user-email').textContent = 'Please sign in to continue';
    document.getElementById('user-avatar').textContent = '?';
    authBtn.textContent = 'Sign In';
    authBtn.className = 'btn';
  }
}

async function checkRecordingStatus(tabId) {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'GET_RECORDING_STATUS' });
    isRecording = response.isRecording;

    if (isRecording) {
      setRecordingState(true);
      statusText.textContent = 'Recording in progress';
    } else {
      setRecordingState(false);
      statusText.textContent = 'Ready to record';
    }
  } catch (error) {
    console.error('Error checking recording status:', error);
  }
}

function setRecordingState(recording) {
  isRecording = recording;

  if (recording) {
    recordBtn.classList.add('hidden');
    stopBtn.classList.remove('hidden');
    document.getElementById('meeting-icon').classList.add('recording');
    document.getElementById('meeting-text').textContent = 'Recording...';
  } else {
    recordBtn.classList.remove('hidden');
    stopBtn.classList.add('hidden');
    document.getElementById('meeting-icon').classList.remove('recording');
    document.getElementById('meeting-text').textContent = 'Ready to record';
  }
}

// Event listeners
authBtn.addEventListener('click', async () => {
  if (currentUser) {
    // Sign out
    try {
      await chrome.runtime.sendMessage({ type: 'SIGN_OUT' });
      currentUser = null;
      updateAuthUI(false);
      meetingSection.classList.add('hidden');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  } else {
    // Sign in - open auth page
    chrome.tabs.create({ url: `${API_BASE_URL}/auth/signin` });
    window.close();
  }
});

recordBtn.addEventListener('click', async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!currentUser) {
      alert('Please sign in first');
      return;
    }

    const response = await chrome.runtime.sendMessage({
      type: 'START_RECORDING',
      meetingId: `meet_${Date.now()}`
    });

    if (response.success) {
      setRecordingState(true);
      statusText.textContent = 'Recording started';
    } else {
      alert('Failed to start recording: ' + response.error);
    }
  } catch (error) {
    console.error('Error starting recording:', error);
    alert('Failed to start recording');
  }
});

stopBtn.addEventListener('click', async () => {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'STOP_RECORDING' });

    if (response.success) {
      setRecordingState(false);
      statusText.textContent = 'Recording stopped';
    } else {
      alert('Failed to stop recording: ' + response.error);
    }
  } catch (error) {
    console.error('Error stopping recording:', error);
    alert('Failed to stop recording');
  }
});

viewBtn.addEventListener('click', () => {
  if (currentMeetingId) {
    chrome.tabs.create({ url: `${API_BASE_URL}/dashboard/meeting/${currentMeetingId}` });
  } else {
    chrome.tabs.create({ url: `${API_BASE_URL}/dashboard` });
  }
  window.close();
});

openDashboardBtn.addEventListener('click', () => {
  chrome.tabs.create({ url: `${API_BASE_URL}/dashboard` });
  window.close();
});

settingsBtn.addEventListener('click', () => {
  chrome.tabs.create({ url: `${API_BASE_URL}/dashboard/settings` });
  window.close();
});

helpBtn.addEventListener('click', () => {
  chrome.tabs.create({ url: `${API_BASE_URL}/help` });
  window.close();
});

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message) => {
  switch (message.type) {
    case 'RECORDING_STARTED':
      setRecordingState(true);
      statusText.textContent = 'Recording in progress';
      currentMeetingId = message.meetingId;
      break;

    case 'RECORDING_STOPPED':
      setRecordingState(false);
      statusText.textContent = 'Recording stopped';
      break;

    case 'TRANSCRIPT_UPDATE':
      // Could update a transcript preview here
      break;
  }
});

function showError(message) {
  statusText.textContent = message;
  statusText.style.color = '#ea4335';
}
