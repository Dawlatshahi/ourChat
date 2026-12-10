/** @type {import('next').NextConfig} */
// NEXT_PUBLIC_* settings are read from .env.local automatically (see .env.example).
const nextConfig = {
	reactStrictMode: false,
	// This app lives in client/; stops Next from guessing the root from other lockfiles.
	turbopack: { root: __dirname },
	images: {
		// Pictures come from many places (Google, Cloudinary, data URLs), so
		// show them as-is instead of running them through the Next image optimizer.
		unoptimized: true,
	},
};

module.exports = nextConfig;
