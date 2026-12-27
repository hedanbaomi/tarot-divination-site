// Every published asset below has one owner. A new script or stylesheet must choose a category.
export const androidOnly = [
  'css/android-shell.css', 'js/android-i18n-overrides.js',
  'js/back-handler.js', 'js/menu.js', 'js/telemetry-notice.js',
];

export const webOnly = [
  'manifest.webmanifest', 'sw.js', 'js/pwa-register.js', 'js/web-analytics.js',
  'js/web-announcements.js', 'js/web-telemetry.js', 'assets/icons/favicon.svg',
  'assets/icons/apple-touch-icon.png', 'assets/icons/pwa-icon-192.png',
  'assets/icons/pwa-icon-512.png', 'assets/icons/pwa-icon-maskable-512.png',
];

// These files exist on both surfaces and have independent implementations or licensing text.
export const platformOwned = [
  'index.html', 'classic.html', 'ai.html', 'lenormand.html', 'astrology.html', 'LICENSE.md', 'js/lxxxi-media.js',
  'assets/cards/LXXXI_SOURCE.md', 'assets/cards/m/SOURCE.md',
];

const styles = [
  'ai-chat', 'card-notes', 'classic-shuffle', 'custom-spreads', 'free-board', 'full-backup',
  'astrology', 'astro-map', 'lenormand', 'lxxxi-realms', 'reading-image', 'redesign', 'styles',
];
const scripts = [
  'vendor/astronomy-engine',
  'astro-app', 'astro-atlas', 'astro-books-ancient', 'astro-books-classical', 'astro-books-horary', 'astro-books-modern',
  'astro-calendar', 'astro-context', 'astro-editor', 'astro-engine', 'astro-events', 'astro-glyphs', 'astro-horary',
  'astro-houses', 'astro-land', 'astro-map', 'astro-meaning', 'astro-methods', 'astro-minors',
  'astro-places', 'astro-sky', 'astro-stars', 'astro-store', 'astro-study', 'astro-tables', 'astro-tradition',
  'astro-view', 'astro-wheel', 'astro-medical', 'astro-guide', 'astro-workbooks',
  'ai-chat-store', 'ai-context', 'ai-message-ui', 'ai-persona', 'ai-providers', 'ai-settings-ui', 'ai-skills', 'ai-telemetry', 'ai-ui',
  'announcements', 'app', 'card-notes-store', 'card-notes', 'celestial-sky', 'classic/app',
  'classic/celestial-sky', 'classic/messages', 'custom-selects', 'custom-spread-ui', 'custom-spreads',
  'deck-ring', 'deck-shuffle', 'dialogs', 'free-board-draft', 'free-board-model', 'free-board-ui',
  'full-backup', 'full-backup-ui', 'history-detail-ui', 'history-markdown', 'history-records', 'history-stats',
  'history-stats-ui', 'history-store', 'history-ui', 'i18n-data-en', 'i18n', 'lenormand', 'lenormand-ai', 'lenormand-pairs', 'lenormand-ui', 'lxxxi-data', 'mystagogus-data',
  'native-file-export', 'page-version', 'platform', 'reading-image', 'reading-image-ui', 'segmented',
  'shuffle-gesture', 'spread-settings', 'spreads', 'tarot-data', 'theme',
];
const icons = ['parchment-sun-blank', 'parchment-sun', 'sky-face-celestial', 'sky-face-ember', 'sky-face-grove'];
const suits = ['cups', 'pentacles', 'swords', 'wands'];
const ranks = [
  'ace', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'page', 'knight', 'queen', 'king',
];
function numberedCards(prefix, first, count) {
  return Array.from({ length: count }, (_, i) => prefix + String(first + i).padStart(2, '0') + '.jpeg');
}

export const shared = [
  ...styles.map(name => `css/${name}.css`),
  ...scripts.map(name => `js/${name}.js`),
  ...icons.map(name => `assets/icons/${name}.webp`),
  'assets/cards/SOURCE.md', 'assets/cards/m/m-back.jpeg',
  'assets/astro/OFL.txt',
  'assets/cards/lenormand/SOURCE.md',
  ...numberedCards('assets/cards/lenormand/', 1, 36),
  ...numberedCards('assets/cards/major-', 0, 22),
  ...numberedCards('assets/cards/m/m-', 1, 78),
  ...suits.flatMap(suit => ranks.map(rank => `assets/cards/minor-${suit}-${rank}.jpeg`)),
];
