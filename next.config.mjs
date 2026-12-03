// Published demo media is a fallback. Files in the project's public/ directory win.
const mediaOrigin = 'https://kit.outrender.net'
export default {
  output: process.env.BUILD_STANDALONE === '1' ? 'standalone' : undefined,
  outputFileTracingIncludes: { '/*': ['./content/blog/**/*'] },
  async rewrites() {
    const directories = ['media', 'video', 'logos', 'team', 'compare', 'lottie']
    const images = ['gradient-aurora.webp', 'gradient-color.webp', 'gradient-footer.webp',
      'icon-3d-fire.webp', 'icon-3d-love.webp']
    return { beforeFiles: [], afterFiles: [], fallback: [
      ...directories.map(dir => ({ source: '/' + dir + '/:asset*', destination: mediaOrigin + '/' + dir + '/:asset*' })),
      ...images.map(file => ({ source: '/' + file, destination: mediaOrigin + '/' + file })),
    ] }
  },
}
