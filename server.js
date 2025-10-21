const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);


const WORDS = ['socket', 'scene', 'sunset', 'banana', 'computer', 'javascript', 'express', 'node'];

function pickWord() {
  return WORDS[Math.floor(Math.random() * WORDS.length)];
}

function maskWord(word) {
  if (!word) return '';
  const len = word.length;
  return word.split('').map((ch, i) => {
    if (i === 0 || i === len - 1) return ch;
    return '_';
  }).join('');
}

let secretWord = pickWord();
let messages = [];
const MAX_HISTORY = 200;

function pushMessage(msg) {
  messages.push(msg);
  if (messages.length > MAX_HISTORY) messages.shift();
}

app.use(express.static(path.join(__dirname, 'public')));

io.on('connection', (socket) => {
  console.log('socket connected', socket.id);

  socket.on('join', (data) => {
    const name = (data && data.name) ? String(data.name).trim() : 'Anonymous';
    socket.data.name = name;

    socket.emit('init', {
      history: messages,
      maskedWord: maskWord(secretWord)
    });

    const joinMsg = { sender: 'System', text: `${name} joined the game.` };
    pushMessage(joinMsg);
    io.emit('broadcast', joinMsg);
  });

  socket.on('chat', (payload) => {
    const text = (payload && payload.text) ? String(payload.text).trim() : '';
    const name = socket.data.name || 'Anonymous';
    if (!text) return;

    if (text.toLowerCase() === secretWord.toLowerCase()) {
      const winMsg = { sender: 'System', text: `${name} won! "${secretWord}" is the exact word!` };
      pushMessage(winMsg);
      io.emit('broadcast', winMsg);

      secretWord = pickWord();
      const newRoundMsg = { sender: 'System', text: `A new word has been chosen — start guessing!` };
      pushMessage(newRoundMsg);
      io.emit('broadcast', newRoundMsg);
      io.emit('updateMask', { maskedWord: maskWord(secretWord) });
      return;
    }

    const userMsg = { sender: name, text: text };
    pushMessage(userMsg);
    io.emit('broadcast', userMsg);
  });

  socket.on('giveup', () => {
    const name = socket.data.name || 'Someone';
    const giveupMsg = { sender: 'System', text: `${name} gave up! The word was "${secretWord}".` };
    pushMessage(giveupMsg);
    io.emit('broadcast', giveupMsg);

    // new round
    secretWord = pickWord();
    const newRoundMsg = { sender: 'System', text: `A new word has been chosen — start guessing!` };
    pushMessage(newRoundMsg);
    io.emit('broadcast', newRoundMsg);

    io.emit('updateMask', { maskedWord: maskWord(secretWord) });
  });

  socket.on('disconnect', () => {
    const name = socket.data.name || 'Someone';
    const leaveMsg = { sender: 'System', text: `${name} left the game.` };
    pushMessage(leaveMsg);
    io.emit('broadcast', leaveMsg);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
