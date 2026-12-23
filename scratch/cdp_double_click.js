const ws = new WebSocket('ws://127.0.0.1:9222/devtools/page/2F55E56EE3F9D44731D7AF817C69EE25');

ws.onopen = () => {
  console.log('Connected to CDP');
  let id = 1;

  function send(method, params) {
    ws.send(JSON.stringify({ id: id++, method, params }));
  }

  const x = 262;
  const y = 268;

  // Move
  send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });

  // Click 1
  send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });

  setTimeout(() => {
    // Click 2
    send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 2 });
    send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 2 });

    setTimeout(() => {
      console.log('Double click sent to element');
      ws.close();
    }, 500);
  }, 80);
};
