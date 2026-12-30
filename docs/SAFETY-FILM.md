# One warning, two outcomes

[Open the safety film](https://boltguard-ai.prosperousolm128.chatgpt.site/#safety) or play the [captioned MP4](../web/BoltGuard-Safety.mp4) offline. The interactive choices are available in the dashboard. The video file plays both outcomes in order.

## Demonstration

Choose **Try decision exercise**. At 0:08, pause to ask which details are directly visible and which events would require additional evidence. The witness marks have moved. The indicator is a scripted cue. It does not establish the condition of the entire structure.

- **Earlier closure** jumps to 0:25. A barrier stops the vehicles before they reach the crossing.
- **Failure sequence** follows the fictional loss of additional connections. The deck separates and two vehicles fall into the river. The film then shows emergency response guidance and replays the approach with a closure.
- **Skip to prevention** goes directly to the alternate approach. The chapter list and expandable scene descriptions let viewers review the story without watching the impact.

The river crossing, timing, damage and traffic are fictional. No named location, field recording, solver output or sensor triggers the incident. The animation exaggerates movement and compresses time. It cannot predict collapse or authorize a closure or reopening.

## References for the discussion

The dashboard includes a short checklist for bystanders and links to [India’s emergency response service](https://112.gov.in/), the [FHWA review of critical findings](https://www.fhwa.dot.gov/bridge/nbip/critical.pdf) and [RNLI water safety](https://rnli.org/water-safety/respect-the-water). The fictional sequence is an original illustration.

## Optional render from source

The finished movie ships with the project. To edit and regenerate it on Linux, use GCC with C++17 and OpenMP, Embree 4 with libembree4.so.4, Python with NumPy, Inter fonts and FFmpeg with libx264, AAC, libass and WebP. From the project root run the following commands.

```bash
bash tools/film/render.sh
python tools/film/finish.py
```

The renderer builds the bridge, fasteners, vehicles, water and spray from procedural geometry. The first stage writes 792 frames at 24 fps into film-build/scene.mp4. The finishing script adds English captions and synthesized mechanical, traffic and splash effects. It replaces web/BoltGuard-Safety.mp4 and web/safety-poster.webp. Review caption fit after changing fonts. Keep the chapter times and exercise pause in web/safety.mjs aligned with the edit.

To check the result, run the normal local dashboard and open #safety. Confirm the full 33-second duration, exercise pause, both choices, direct chapter seeks, keyboard controls and the MP4 download.

On HTTPS the player buffers the complete film (about 16 MB) on the safety page. This allows chapter jumps on static servers that ignore HTTP byte ranges. The player remembers a selection made during loading and releases the media when you leave the page. The local HTTP receiver supports byte ranges directly. Use ?bufferFilm=1#safety to exercise the static player on a local server.
