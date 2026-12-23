import urllib.request, json

try:
    res = urllib.request.urlopen('http://127.0.0.1:9222/json')
    targets = json.loads(res.read())
    print(f"Total targets: {len(targets)}")
    for t in targets:
        print(f"type={t.get('type')}, title={t.get('title')}, url={t.get('url')}, ws={t.get('webSocketDebuggerUrl')}")
except Exception as e:
    print("Error:", e)
