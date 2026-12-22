import { MAX_PLAYERS, DEV_STYLES, BOT_NAMES, BOT_DIFFICULTIES } from '../config/constants.js';
import { App } from '../state/appState.js';

export function buildRoster() {
  const list = [];
  list.push({
    id: 'p1',
    name: App.p1Name || 'Dev 1',
    style: App.p1Style,
    isBot: false,
    tag: App.mode === 'host' ? 'HOST' : 'P1'
  });

  if (App.mode === 'local' && App.localP2) {
    list.push({
      id: 'p2',
      name: 'Dev 2',
      style: (App.p1Style + 1) % DEV_STYLES.length,
      isBot: false,
      tag: 'P2'
    });
  }

  if (App.mode === 'host') {
    App.guestConns.forEach(g => {
      list.push({
        id: g.playerId,
        name: g.name,
        style: g.style,
        isBot: false,
        tag: 'ONLINE'
      });
    });
  }

  const desiredBots =
    App.mode === 'host' ? App.hostBotCount : App.mode === 'local' ? App.botCount : 0;

  const botTag = (BOT_DIFFICULTIES[App.botLevel] || BOT_DIFFICULTIES.mid).tag;
  let bIdx = 0;
  while (list.length < MAX_PLAYERS && bIdx < desiredBots) {
    list.push({
      id: 'bot_' + (bIdx + 1),
      name: BOT_NAMES[bIdx % BOT_NAMES.length],
      style: (list.length + 1) % DEV_STYLES.length,
      isBot: true,
      tag: botTag
    });
    bIdx++;
  }
  return list;
}
