/**
 * PostCSS Configuration for Endzone Simulator Frontend
 *
 * This configuration enables Tailwind CSS and Autoprefixer.
 * Make sure to run `npm install` to install the required dependencies:
 * - tailwindcss
 * - autoprefixer
 *
 * If you encounter "Cannot find module 'tailwindcss'" error:
 * 1. Run `npm install` from the project root
 * 2. Or run `npm install -D tailwindcss postcss autoprefixer` from packages/frontend
 */
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
