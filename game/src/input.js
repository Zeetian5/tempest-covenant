// Mouse and keyboard input: converts pointer positions into the logical
// 1280x800 view, dispatches clicks to the hit regions render.js registered,
// tracks hand/reward hover, and forwards keys to the game.

export function bindInput(canvas, game, onAction, onKey, viewW, viewH) {
  const toView = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * viewW,
      y: ((event.clientY - rect.top) / rect.height) * viewH,
    };
  };
  const hitAt = (x, y) => {
    // Last registered wins: overlays and hand cards sit on top.
    for (let i = game.hits.length - 1; i >= 0; i--) {
      const hit = game.hits[i];
      if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) return hit;
    }
    return null;
  };

  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toView(event);
    const hit = hitAt(x, y);
    game.hoverHand = hit?.action === 'handCard' ? hit.data : -1;
    game.hoverReward = hit?.action === 'rewardCard' ? hit.data : -1;
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });

  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = toView(event);
    const hit = hitAt(x, y);
    if (hit) { onAction(game, hit.action, hit.data); return; }
    // Clicking the opponent's side during Battle with an attacker chosen
    // and an empty enemy field declares a direct attack.
    if (game.screen === 'duel' && game.selectedAttacker && y < 300) {
      onAction(game, 'directAttack');
    }
  });

  addEventListener('keydown', (event) => {
    if (event.repeat) return;
    onKey(game, event.key);
  });
}
