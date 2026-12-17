import { defineConfig } from '@tarojs/cli';

export default defineConfig({
  projectName: 'go_a_fm',
  date: '2026-12-16',
  designWidth: 750,
  deviceRatio: {
    640: 2.34 / 2,
    750: 1,
    375: 2,
    828: 1.81 / 2,
  },
  sourceRoot: 'src',
  outputRoot: 'dist',
  plugins: ['@tarojs/plugin-framework-react', '@tarojs/plugin-platform-weapp'],
  defineConstants: {
    API_BASE_URL: JSON.stringify(process.env.TARO_APP_API_BASE || 'http://127.0.0.1:8787/api'),
  },
  framework: 'react',
  compiler: 'webpack5',
  mini: {
    webpackChain(chain) {
      // Webpack 5.97+ strictly validates ProgressPlugin options used by webpackbar
      chain.plugins.delete('webpackbar');
    },
    postcss: {
      pxtransform: {
        enable: true,
        config: {},
      },
      cssModules: {
        enable: false,
      },
    },
  },
});
