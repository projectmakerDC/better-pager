const express = require('express');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory inbox store: { PIN: [{ from, text, ts }] }
// NOTE: this resets whenever the server restarts. Fine for testing,
// not durable enough for a real product (swap for a real database later).
const inboxes = {};

function isValidPin(pin) {
  return typeof pin === 'string' && /^[A-Z0-9]{8}$/.test(pin);
}

// Get all messages for a PIN
app.get('/api/inbox/:pin', (req, res) => {
  const pin = String(req.params.pin || '').toUpperCase();
  if (!isValidPin(pin)) return res.status(400).json({ error: 'invalid pin' });
  res.json(inboxes[pin] || []);
});

// Send a page to a PIN
app.post('/api/send', (req, res) => {
  const { to, from, text } = req.body || {};
  const toPin = String(to || '').toUpperCase();
  const fromPin = String(from || '').toUpperCase();

  if (!isValidPin(toPin)) return res.status(400).json({ error: 'invalid recipient pin' });
  if (!isValidPin(fromPin)) return res.status(400).json({ error: 'invalid sender pin' });
  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'message required' });
  }

  if (!inboxes[toPin]) inboxes[toPin] = [];
  inboxes[toPin].push({
    from: fromPin,
    text: text.trim().slice(0, 160),
    ts: Date.now()
  });

  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('PagePin server listening on port ' + PORT));
