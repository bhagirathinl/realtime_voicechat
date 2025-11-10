let peerConnection = null;
let dataChannel = null;
let isConnected = false;

// UI Elements
const connectBtn = document.getElementById('connectBtn');
const disconnectBtn = document.getElementById('disconnectBtn');
const statusEl = document.getElementById('status');
const transcriptEl = document.getElementById('transcript');

// Event listeners
connectBtn.addEventListener('click', connect);
disconnectBtn.addEventListener('click', disconnect);

async function connect() {
  try {
    updateStatus('connecting', 'Connecting...');
    connectBtn.disabled = true;

    // Create RTCPeerConnection
    peerConnection = new RTCPeerConnection();

    // Set up audio
    const ms = await navigator.mediaDevices.getUserMedia({ audio: true });
    ms.getTracks().forEach(track => peerConnection.addTrack(track, ms));

    // Set up data channel for events
    dataChannel = peerConnection.createDataChannel("oai-events");

    dataChannel.addEventListener("message", (e) => {
      handleServerMessage(JSON.parse(e.data));
    });

    // Handle incoming audio
    peerConnection.ontrack = (e) => {
      const audioEl = document.createElement("audio");
      audioEl.autoplay = true;
      audioEl.srcObject = e.streams[0];
    };

    // Create and send offer
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);

    // Send SDP to our backend
    const response = await fetch("/session", {
      method: "POST",
      headers: { "Content-Type": "application/sdp" },
      body: offer.sdp,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to create session: ${errorText}`);
    }

    const answerSdp = await response.text();
    await peerConnection.setRemoteDescription({
      type: "answer",
      sdp: answerSdp,
    });

    isConnected = true;
    updateStatus('connected', 'Connected - Speak now!');
    disconnectBtn.disabled = false;
    animateVisualizer();

    addTranscriptMessage('system', 'Connected! Start speaking to chat with the AI assistant.');

  } catch (error) {
    console.error('Error connecting:', error);
    addTranscriptMessage('system', `Error: ${error.message}`);
    updateStatus('disconnected', 'Disconnected');
    connectBtn.disabled = false;
    disconnect();
  }
}

function disconnect() {
  if (dataChannel) {
    dataChannel.close();
    dataChannel = null;
  }

  if (peerConnection) {
    peerConnection.close();
    peerConnection = null;
  }

  isConnected = false;
  updateStatus('disconnected', 'Disconnected');
  connectBtn.disabled = false;
  disconnectBtn.disabled = true;
}

async function handleServerMessage(message) {
  console.log('Received message:', message.type);

  switch (message.type) {
    case 'error':
      addTranscriptMessage('system', message.message || 'An error occurred');
      break;

    case 'conversation.item.created':
      if (message.item && message.item.role) {
        console.log('Conversation item created:', message.item.role);
      }
      break;

    case 'response.audio_transcript.delta':
      if (message.delta) {
        updateTranscript('assistant', message.delta, true);
      }
      break;

    case 'conversation.item.input_audio_transcription.completed':
      if (message.transcript) {
        addTranscriptMessage('user', message.transcript);
      }
      break;

    case 'input_audio_buffer.speech_started':
      console.log('Speech started');
      break;

    case 'input_audio_buffer.speech_stopped':
      console.log('Speech stopped');
      break;

    case 'response.function_call_arguments.done':
      // OpenAI is requesting a function call
      console.log('Function call requested:', message);
      await handleFunctionCall(message);
      break;

    case 'response.done':
      console.log('Response completed');
      break;
  }
}

async function handleFunctionCall(message) {
  try {
    const { call_id, name, arguments: args } = message;

    addTranscriptMessage('system', `🔧 Calling function: ${name}...`);

    // Execute the function via our server
    const response = await fetch('/execute-tool', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        functionCall: {
          name: name,
          arguments: args
        }
      })
    });

    const result = await response.json();

    console.log('Function result:', result);

    // Send the function output back through the data channel
    if (dataChannel && dataChannel.readyState === 'open') {
      dataChannel.send(JSON.stringify({
        type: 'conversation.item.create',
        item: {
          type: 'function_call_output',
          call_id: call_id,
          output: JSON.stringify(result)
        }
      }));

      // Request the assistant to respond
      dataChannel.send(JSON.stringify({
        type: 'response.create'
      }));
    }

    if (result.success) {
      addTranscriptMessage('system', `✅ Function ${name} executed successfully`);
    } else {
      addTranscriptMessage('system', `❌ Function ${name} failed: ${result.error}`);
    }

  } catch (error) {
    console.error('Error handling function call:', error);
    addTranscriptMessage('system', `Error executing function: ${error.message}`);
  }
}

let currentAssistantMessage = null;

function updateTranscript(role, text, append = false) {
  if (role === 'assistant' && append) {
    if (!currentAssistantMessage) {
      currentAssistantMessage = document.createElement('div');
      currentAssistantMessage.className = 'message assistant';
      currentAssistantMessage.innerHTML = `
        <div class="role">Assistant</div>
        <div class="text">${text}</div>
      `;
      transcriptEl.appendChild(currentAssistantMessage);
    } else {
      const textEl = currentAssistantMessage.querySelector('.text');
      textEl.textContent += text;
    }
  } else {
    currentAssistantMessage = null;
    addTranscriptMessage(role, text);
  }

  transcriptEl.scrollTop = transcriptEl.scrollHeight;
}

function addTranscriptMessage(role, text) {
  const messageEl = document.createElement('div');
  messageEl.className = `message ${role}`;

  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);
  messageEl.innerHTML = `
    <div class="role">${roleLabel}</div>
    <div class="text">${text}</div>
  `;

  transcriptEl.appendChild(messageEl);
  transcriptEl.scrollTop = transcriptEl.scrollHeight;

  currentAssistantMessage = null;
}

function updateStatus(state, text) {
  statusEl.className = `status ${state}`;
  statusEl.textContent = text;
}

function animateVisualizer() {
  const bars = document.querySelectorAll('.bar');
  const animate = () => {
    if (isConnected) {
      bars.forEach(bar => {
        const height = Math.random() * 50 + 10;
        bar.style.height = `${height}px`;
      });
      setTimeout(animate, 100);
    } else {
      bars.forEach(bar => {
        bar.style.height = '10px';
      });
    }
  };
  animate();
}
