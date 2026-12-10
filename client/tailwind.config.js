/** @type {import('tailwindcss').Config} */
// Colours are CSS variables (see src/styles/globals.css), so every class
// works in both themes: light by default, dark when <html class="dark">.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

module.exports = {
	content: ['./src/**/*.{js,jsx,ts,tsx}'],
	darkMode: 'class',
	theme: {
		extend: {
			colors: {
				app: v('app'),
				surface: v('surface'),
				medium: v('surface'),
				secondary: v('muted'),
				'photopicker-overlay-background': 'rgba(15,23,42,0.8)',
				'dropdown-background': v('dropdown'),
				'dropdown-background-hover': v('hover'),
				'input-background': v('input'),
				'primary-strong': v('text'),
				'panel-header-background': v('panel'),
				'panel-header-icon': v('icon'),
				'icon-lighter': v('muted'),
				accent: v('accent'),
				online: '#22c55e',
				'accent-strong': v('accent-strong'),
				'search-input-container-background': v('surface'),
				'conversation-border': v('border'),
				'conversation-panel-background': v('surface'),
				'background-default-hover': v('hover'),
				'incoming-background': v('incoming'),
				'outgoing-background': v('outgoing'),
				'bubble-meta': v('meta'),
				'login-bg': v('login'),
				'empty-border': v('border'),
			},
			gridTemplateColumns: {
				main: 'minmax(300px, 1fr) 2.4fr',
			},
			keyframes: {
				shimmer: { '100%': { transform: 'translateX(100%)' } },
			},
		},
	},
	plugins: [],
};
