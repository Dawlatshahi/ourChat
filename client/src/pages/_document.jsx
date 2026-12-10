import { Head, Html, Main, NextScript } from 'next/document';

// Set the theme before the page paints, so there is no flash of the wrong theme.
const themeScript = `
(function () {
  try {
    var saved = localStorage.getItem('theme');
    var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle('dark', dark);
  } catch (e) {}
})();
`;

export default function Document() {
	return (
		<Html lang="en">
			<Head>
				<meta name="theme-color" content="#4f46e5" />
				<meta
					name="description"
					content="ourChat: real-time chat with voice notes, images and calls."
				/>
				<script dangerouslySetInnerHTML={{ __html: themeScript }} />
			</Head>
			<body>
				<div id="photo-picker-element"></div>
				<Main />
				<NextScript />
			</body>
		</Html>
	);
}
