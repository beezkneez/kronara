# "See Kronara" social video

GSAP composition (comp.html) rendered frame by frame with Playwright, encoded with ffmpeg-static.
Uses the hero screenshots in docs/assets/screenshots (hero-*-dark.webp, phone-*-dark.webp). No music.

    npm i playwright ffmpeg-static            # once, anywhere; point NODE_PATH at it
    node render.js v kronara-60s-1080x1920.mp4   # Reels / Stories
    node render.js s kronara-60s-1080x1080.mp4   # feed

Font: comp.html links mont.css (Montserrat 500/600/700 from Google Fonts, saved next to it as
m1-3.ttf). Download those once beside comp.html, or drop the link and it falls back to the system font.
MP4s are not kept in git (7-9 MB each).
