const socket = io();


let name = '';
while (!name) {
  name = prompt('Enter your name:') || '';
  name = name.trim();
}
socket.emit('join', { name });

const chatBox = document.getElementById('chatBox');
const maskedEl = document.getElementById('maskedWord');
const form = document.getElementById('form');
const input = document.getElementById('input');
const giveupBtn = document.getElementById('giveupBtn');

function appendMessage(msg) {
  const div = document.createElement('div');
  div.className = 'msg';
  if (msg.sender === 'System') div.classList.add('system');

  const sender = document.createElement('span');
  sender.className = 'sender';
  sender.textContent = msg.sender + ':';

  const text = document.createElement('span');
  text.className = 'text';
  text.textContent = ' ' + msg.text;

  div.appendChild(sender);
  div.appendChild(text);
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

socket.on('init', (payload) => {
  chatBox.innerHTML = '';
  if (payload.history && Array.isArray(payload.history)) {
    payload.history.forEach(m => appendMessage(m));
  }
  maskedEl.textContent = payload.maskedWord || '';
});

socket.on('broadcast', (msg) => {
  appendMessage(msg);
});

socket.on('updateMask', (data) => {
  maskedEl.textContent = data.maskedWord;
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  socket.emit('chat', { text });
  input.value = '';
  input.focus();
});


giveupBtn.addEventListener('click', () => {
  if (confirm('Are you sure you want to give up?')) {
    socket.emit('giveup');
  }
});
