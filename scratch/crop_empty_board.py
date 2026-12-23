from PIL import Image

img = Image.open('screenshots/board/board-canvas-empty.png')
w, h = img.size
print(f"Empty canvas screenshot size: {w}x{h}")

# Save full board canvas screenshot as screenshots/board/board-canvas.png
img.save('screenshots/board/board-canvas.png')

# 1. Header with Breadcrumb: Home / Mood Board
header = img.crop((0, 0, w, 52))
header.save('screenshots/board/inner-header.png')

# 2. Breadcrumb closeup
breadcrumb = img.crop((15, 0, 400, 52))
breadcrumb.save('screenshots/board/inner-breadcrumb.png')

# 3. Canvas view
canvas = img.crop((72, 52, w, h))
canvas.save('screenshots/board/canvas-grid-empty.png')

print("Cropped empty board canvas sections successfully!")
