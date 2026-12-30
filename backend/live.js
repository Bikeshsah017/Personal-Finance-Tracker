const listeners = new Map();

exports.subscribe = (req, res) => {
  const id = req.user.id;
  const streams = listeners.get(id) || new Set();
  listeners.set(id, streams);
  streams.add(res);
  res.set({ "Content-Type": "text/event-stream", "X-Accel-Buffering": "no", "Cache-Control": "no-store" });
  res.write("retry: 2000\ndata: ready\n\n");
  const heartbeat = setInterval(() => {
    if (Date.now() >= req.expires) return res.end();
    res.write(": keep-alive\n\n");
  }, 15000);
  res.once("close", () => {
    clearInterval(heartbeat);
    streams.delete(res);
    if (!streams.size) listeners.delete(id);
  });
};

exports.changed = id => {
  for (const stream of listeners.get(id) || []) stream.write("data: changed\n\n");
};
