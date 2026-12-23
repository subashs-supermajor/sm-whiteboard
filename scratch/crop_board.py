from PIL import Image

img = Image.open('screenshots/board/board-full.png')
w, h = img.size
print(f"Board full screenshot: {w}x{h}")

# 1. Header (breadcrumb showing Home / Mood Board, Saved, Share, Export, View 100%)
header = img.crop((0, 0, w, 52))
header.save('screenshots/board/board-header.png')

# 2. Template Picker Modal / Drawer (centered)
# Let's locate where the template dialog is
# Usually centered horizontally
template_dialog = img.crop((w//2 - 350, 100, w//2 + 350, h - 80))
template_dialog.save('screenshots/board/template-modal.png')

# 3. Breadcrumb crop specifically
breadcrumb = img.crop((15, 0, 350, 52))
breadcrumb.save('screenshots/board/board-breadcrumb.png')

# 4. Header actions crop (Saved, Share, Export, View 100%)
header_actions = img.crop((w - 700, 0, w, 52))
header_actions.save('screenshots/board/board-header-actions.png')

print("Cropped board screenshots successfully!")
