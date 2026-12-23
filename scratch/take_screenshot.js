const ws = new WebSocket('ws://127.0.0.1:9222/devtools/page/2F55E56EE3F9D44731D7AF817C69EE25');
const fs = require('fs');

ws.onopen = () => {
  let id = 1;

  function call(method, params = {}) {
    return new Promise((resolve, reject) => {
      const msgId = id++;
      const timeout = setTimeout(() => reject(new Error('timeout for ' + method)), 8000);
      const handler = (evt) => {
        const data = JSON.parse(evt.data);
        if (data.id === msgId) {
          clearTimeout(timeout);
          ws.removeEventListener('message', handler);
          if (data.error) reject(data.error);
          else resolve(data.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  }

  async function run() {
    try {
      console.log('Sending Page.captureScreenshot...');
      const res = await call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync('screenshots/board/board-canvas-empty.png', Buffer.from(res.data, 'base64'));
      console.log('Screenshot saved, size:', fs.statSync('screenshots/board/board-canvas-empty.png').size);
    } catch (err) {
      console.error('Error:', err.message);
    }
    ws.close();
  }

  run();
};
