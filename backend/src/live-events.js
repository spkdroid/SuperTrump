const { EventEmitter } = require('events');

const emitter = new EventEmitter();
const historyByGame = new Map();
const MAX_HISTORY = 50;

function normalizeGameId(gameId) {
  return String(gameId);
}

function appendHistory(gameId, event) {
  const key = normalizeGameId(gameId);
  const history = historyByGame.get(key) || [];
  history.push({
    id: event.id || `${event.type}-${Date.now()}-${Math.random()}`,
    gameId: Number(gameId),
    occurred_at: event.occurred_at || new Date().toISOString(),
    ...event,
  });
  if (history.length > MAX_HISTORY) {
    history.splice(0, history.length - MAX_HISTORY);
  }
  historyByGame.set(key, history);
  return history[history.length - 1];
}

function publishGameEvent(gameId, event) {
  const payload = appendHistory(gameId, event);
  emitter.emit(normalizeGameId(gameId), payload);
  return payload;
}

function sendSse(res, eventName, data) {
  res.write(`event: ${eventName}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function streamGameEvents(req, res) {
  const key = normalizeGameId(req.params.id);
  const history = historyByGame.get(key) || [];

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
  });
  res.write(': connected\n\n');
  sendSse(res, 'snapshot', { gameId: Number(req.params.id), history });

  const listener = (event) => {
    sendSse(res, 'event', event);
  };

  emitter.on(key, listener);

  const heartbeat = setInterval(() => {
    res.write(': ping\n\n');
  }, 15000);

  const cleanup = () => {
    clearInterval(heartbeat);
    emitter.off(key, listener);
  };

  req.on('close', cleanup);
  res.on('close', cleanup);
}

module.exports = {
  publishGameEvent,
  streamGameEvents,
};
