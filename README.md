# AI Realtime Voice Chat

A simple realtime voice chat application powered by OpenAI's Realtime API. Speak naturally with an AI assistant using voice input and output.

## Features

- **Real-time Voice Conversation**: Speak and hear responses from the AI in real-time
- **Natural Interaction**: Server-side Voice Activity Detection (VAD) for natural conversation flow
- **Audio Streaming**: Low-latency audio streaming using WebSockets
- **Simple UI**: Clean, modern interface with conversation transcript
- **Audio Visualization**: Visual feedback during conversation

## Prerequisites

- Node.js (v16 or higher)
- OpenAI API key with access to the Realtime API
- Modern web browser with microphone access

## Installation

1. Clone or download this repository

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file from the example:
   ```bash
   cp .env.example .env
   ```

4. Add your OpenAI API key to the `.env` file:
   ```
   OPENAI_API_KEY=your_actual_api_key_here
   ```

## Usage

1. Start the server:
   ```bash
   npm start
   ```

2. Open your browser and navigate to:
   ```
   http://localhost:3000
   ```

3. Click "Start Chat" and allow microphone access when prompted

4. Start speaking! The AI will respond with voice and text

5. Click "Stop Chat" to end the conversation

## How It Works

### Architecture

```
Client (Browser) <--> WebSocket <--> Node.js Server <--> OpenAI Realtime API
```

1. **Client**: Captures audio from microphone, sends PCM16 audio data via WebSocket, receives and plays audio responses
2. **Server**: Acts as a relay between client and OpenAI's Realtime API, forwards messages bidirectionally
3. **OpenAI Realtime API**: Processes audio input, generates conversational responses with voice and text

### Audio Format

- Input: PCM16 (16-bit PCM audio) at 24kHz
- Output: PCM16 (16-bit PCM audio) at 24kHz

### Key Technologies

- **WebSocket**: Real-time bidirectional communication
- **Web Audio API**: Audio capture and playback in the browser
- **Express.js**: Web server for serving static files
- **OpenAI Realtime API**: AI-powered voice conversation

## API Pricing

The OpenAI Realtime API pricing (as of 2025):
- Audio Input: $100 per 1M tokens (~$0.06 per minute)
- Audio Output: $200 per 1M tokens (~$0.24 per minute)

## Configuration

You can modify the AI assistant's behavior by editing the session configuration in `server.js`:

```javascript
session: {
  modalities: ['text', 'audio'],
  instructions: 'Your custom instructions here',
  voice: 'alloy', // Options: alloy, echo, shimmer
  turn_detection: {
    type: 'server_vad' // Server-side voice activity detection
  }
}
```

Available voices: `alloy`, `echo`, `shimmer`

## Troubleshooting

### "OpenAI API key not configured" error
- Make sure you've created a `.env` file and added your API key
- Restart the server after adding the API key

### Microphone not working
- Check browser permissions for microphone access
- Ensure you're using HTTPS or localhost (required for microphone access)

### No audio output
- Check browser audio settings
- Verify your speakers/headphones are working
- Check browser console for errors

### Connection issues
- Verify your OpenAI API key is valid and has Realtime API access
- Check your internet connection
- Look at server logs for detailed error messages

## Project Structure

```
Realtime_voicechat/
├── server.js           # Node.js WebSocket relay server
├── package.json        # Dependencies and scripts
├── .env               # Environment variables (create from .env.example)
├── .env.example       # Example environment variables
├── README.md          # This file
└── public/
    ├── index.html     # Frontend UI
    └── app.js         # Client-side WebSocket and audio handling
```

## Security Notes

- Never commit your `.env` file with API keys to version control
- The `.gitignore` file should include `.env` to prevent accidental commits
- Keep your OpenAI API key secure and rotate it if exposed
- Consider adding rate limiting for production use

## Resources

- [OpenAI Realtime API Documentation](https://platform.openai.com/docs/guides/realtime)
- [Web Audio API Documentation](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
- [WebSocket API Documentation](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)

## License

MIT

## Support

For issues related to:
- This application: Check the troubleshooting section above
- OpenAI API: Visit [OpenAI Support](https://help.openai.com/)
- Browser compatibility: Check [Can I Use](https://caniuse.com/) for Web Audio API support
