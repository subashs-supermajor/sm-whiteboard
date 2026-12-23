import json

with open(r'C:\Users\HP\.gemini\antigravity\brain\5a563307-daa7-4c2f-ae77-9174a835e86d\.system_generated\steps\377\output.txt', 'r', encoding='utf-8') as f:
    data = json.load(f)

nr = data['normalized_result']
ax_nodes = nr.get('accessibility', {}).get('nodes', [])
print(f"Total accessibility nodes on Mood Board: {len(ax_nodes)}")

named = [n for n in ax_nodes if n.get('name') and not n.get('ignored')]
print(f"Named accessible nodes: {len(named)}")
for n in named:
    print(f"role={n.get('role'):15s} name='{n.get('name')}' id={n.get('node_id')}")
