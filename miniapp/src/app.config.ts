export default defineAppConfig({
  pages: [
    'pages/home/index',
    'pages/create/index',
    'pages/resources/index',
    'pages/profile/index',
    'pages/works/index',
    'pages/pricing/index',
    'pages/redeem/index',
    'pages/works-detail/index',
  ],
  window: {
    backgroundTextStyle: 'dark',
    navigationBarBackgroundColor: '#F7F5F0',
    navigationBarTitleText: '一稿成片',
    navigationBarTextStyle: 'black',
    backgroundColor: '#F7F5F0',
  },
  tabBar: {
    custom: true,
    color: '#726D64',
    selectedColor: '#141414',
    backgroundColor: '#FFFFFF',
    borderStyle: 'white',
    list: [
      { pagePath: 'pages/home/index', text: '片场' },
      { pagePath: 'pages/create/index', text: '创作台' },
      { pagePath: 'pages/resources/index', text: '灵感库' },
      { pagePath: 'pages/profile/index', text: '我的' },
    ],
  },
});
