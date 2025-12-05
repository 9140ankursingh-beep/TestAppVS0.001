# Google Meet Recorder

A complete production-ready web application + Chrome extension that automatically records, transcribes, and summarizes Google Meet meetings using AI.

## 🚀 Features

- **Auto-detect Google Meet calls** - Automatically detects when you're in a Google Meet session
- **Real-time audio recording** - Captures tab audio during meetings
- **Live transcription** - Streams audio to Deepgram for real-time speech-to-text
- **AI-powered summaries** - Generates meeting summaries, key points, and action items using OpenAI
- **Beautiful dashboard** - Modern web interface for viewing past meetings and transcripts
- **Chrome extension** - Seamless browser integration with recording controls
- **Secure authentication** - Google OAuth integration via Supabase
- **Database storage** - PostgreSQL database for meetings, transcripts, and user data

## 🏗 Tech Stack

### Frontend
- **Next.js 15** - React framework with App Router
- **TypeScript** - Type-safe JavaScript
- **TailwindCSS** - Utility-first CSS framework
- **ShadCN UI** - Modern component library
- **Zustand** - Lightweight state management

### Backend
- **Supabase** - Database + Auth + Edge Functions
- **Deepgram** - Real-time speech transcription
- **OpenAI GPT-4** - AI summary generation
- **WebSockets** - Real-time communication

### Chrome Extension
- **Manifest V3** - Modern Chrome extension format
- **Background Service Worker** - Handles audio processing
- **Content Scripts** - Injects UI into Google Meet
- **Popup Interface** - Quick access controls

## 📋 Prerequisites

Before you begin, ensure you have:

- Node.js 18+ and npm
- Google Chrome browser
- Git

## 🔑 Required API Keys

### 1. Supabase Setup
1. Go to [supabase.com](https://supabase.com) and create a new project
2. Go to Settings → API to get your project URL and keys
3. Enable Google OAuth in Authentication → Providers

**Environment Variables:**
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### 2. Deepgram API Key
1. Go to [deepgram.com](https://deepgram.com) and sign up
2. Navigate to API Keys section and create a new key

**Environment Variable:**
```env
DEEPGRAM_API_KEY=your_deepgram_api_key
```

### 3. OpenAI API Key
1. Go to [platform.openai.com](https://platform.openai.com) and sign up
2. Go to API Keys section and create a new key

**Environment Variable:**
```env
OPENAI_API_KEY=your_openai_api_key
```

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd google-meet-recorder
npm install
```

### 2. Environment Setup

```bash
cp env-example.txt .env.local
```

Edit `.env.local` with your API keys from above.

### 3. Database Setup

Run the SQL schema in your Supabase SQL editor:

```bash
# Copy the contents of supabase/schema.sql and run in Supabase
```

### 4. Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 5. Chrome Extension Setup

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked"
4. Select the `chrome-extension` folder
5. The extension should now appear in your extensions list

## 🎯 How to Use

### Recording a Meeting

1. **Install the Chrome Extension** - Follow step 5 above
2. **Join a Google Meet** - Navigate to any Google Meet call
3. **Start Recording** - Click the red recording button that appears
4. **View Live Transcript** - See real-time transcription in the panel
5. **End Meeting** - Recording stops automatically, AI summary generates

### Viewing Past Meetings

1. **Open Dashboard** - Go to [http://localhost:3000/dashboard](http://localhost:3000/dashboard)
2. **Browse Meetings** - See all your recorded meetings
3. **View Details** - Click any meeting to see transcript and AI summary
4. **Search & Filter** - Use the search bar to find specific content
5. **Export** - Download transcripts as text files

## 🏛 Project Structure

```
google-meet-recorder/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/               # API routes
│   │   ├── auth/              # Authentication pages
│   │   ├── dashboard/         # Dashboard pages
│   │   └── globals.css        # Global styles
│   ├── components/            # React components
│   │   ├── ui/               # ShadCN UI components
│   │   └── AuthProvider.tsx   # Auth context
│   ├── lib/                   # Utility libraries
│   │   ├── supabase.ts        # Database client
│   │   ├── deepgram.ts        # Transcription client
│   │   ├── openai.ts          # AI client
│   │   └── store.ts           # Zustand store
│   ├── types/                 # TypeScript types
│   └── utils/                 # Helper functions
├── chrome-extension/          # Chrome extension files
│   ├── manifest.json          # Extension manifest
│   ├── background.js          # Service worker
│   ├── content-script.js      # Meet page injection
│   ├── popup.html            # Extension popup
│   └── popup.js              # Popup logic
├── supabase/                  # Database schema
├── env-example.txt            # Environment template
└── README.md
```

## 🔧 Configuration

### Supabase Auth Setup

1. In your Supabase dashboard, go to Authentication → Providers
2. Enable Google OAuth
3. Add your domain to allowed origins: `http://localhost:3000`
4. Configure the OAuth credentials from Google Cloud Console

### Google Cloud Console (for OAuth)

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project or select existing
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs:
   - `https://your-project.supabase.co/auth/v1/callback`

### Chrome Extension Permissions

The extension requests these permissions:
- `activeTab` - Access current tab for recording
- `tabCapture` - Capture tab audio
- `storage` - Store settings
- `identity` - OAuth authentication
- `scripting` - Inject content scripts

## 🚀 Deployment

### Vercel Deployment

1. **Connect Repository**
   ```bash
   # Push to GitHub first
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Deploy on Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Import your GitHub repository
   - Add environment variables from `.env.local`
   - Deploy

3. **Update Extension**
   - Change `API_BASE_URL` in `background.js` and `popup.js`
   - Update manifest.json with production URLs

### Chrome Extension Publishing

1. **Prepare Extension**
   ```bash
   # Update manifest.json
   # Change API_BASE_URL to production URL
   # Add version number
   ```

2. **Package Extension**
   - Zip the `chrome-extension` folder
   - Go to [Chrome Developer Dashboard](https://chrome.google.com/webstore/developer/dashboard)
   - Upload your ZIP file
   - Fill out store listing details

3. **Test & Publish**
   - Test on multiple Google Meet calls
   - Submit for review
   - Wait for approval (usually 1-2 days)

## 🔍 Troubleshooting

### Common Issues

**Extension not loading:**
- Ensure "Developer mode" is enabled in `chrome://extensions/`
- Check that all files are in the `chrome-extension` folder
- Reload the extension after changes

**Recording not working:**
- Check browser console for errors
- Ensure microphone permissions are granted
- Verify you're on a Google Meet page

**Transcription failing:**
- Check Deepgram API key is valid
- Ensure internet connection is stable
- Check browser network tab for API errors

**Auth not working:**
- Verify Supabase URL and keys
- Check Google OAuth configuration
- Ensure redirect URIs are correct

### Debug Mode

Enable debug logging:
```javascript
// In background.js, add:
console.log('Debug:', variable);
```

Check logs in:
- Chrome DevTools → Console (for content script)
- `chrome://extensions/` → Extension → "Inspect views: background page"

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

- **Issues**: Open a GitHub issue
- **Discussions**: Use GitHub Discussions for questions
- **Email**: Contact the maintainers

## 🎯 Roadmap

- [ ] Video recording support
- [ ] Multiple language support
- [ ] Team collaboration features
- [ ] Integration with calendar apps
- [ ] Mobile app companion
- [ ] Advanced search and filtering
- [ ] Custom AI prompts for summaries

---

Built with ❤️ using Next.js, Supabase, Deepgram, and OpenAI
