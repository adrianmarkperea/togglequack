const channel = new BroadcastChannel("togglequack");

let listener = null;

export function broadcast(type) {
  channel.postMessage({ type });
}

export function onBroadcast(callback) {
  if (listener) channel.removeEventListener("message", listener);
  listener = (e) => callback(e.data);
  channel.addEventListener("message", listener);
}
