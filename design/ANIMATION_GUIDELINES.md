# Animation

- Poses: idle, walking, sitting, playing, gathering, sleeping, waking, eating, waving, happy, celebrating.
- Helpers follow the state machine in `frontend/src/game/scene/brain.js`. It has no DOM and is unit-tested.
- Parts move with CSS transforms only. Weather is drawn at 30 fps on one canvas.
- Everything pauses when the tab is hidden or the scene is off screen.
- `prefers-reduced-motion`, or Settings > Camp > Visual effects > Light, stops movement; taps still answer.
- Loading animations only run while something is really loading. No artificial delays.
