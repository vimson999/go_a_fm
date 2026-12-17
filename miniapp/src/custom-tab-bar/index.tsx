import { useEffect, useState } from 'react';
import { Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { tabStore } from '../store/tabStore';
import './index.scss';

const TAB_ITEMS = [
  { pagePath: '/pages/home/index', text: '片场', glyph: '▤' },
  { pagePath: '/pages/create/index', text: '创作台', glyph: '+', prominent: true },
  { pagePath: '/pages/resources/index', text: '灵感库', glyph: '◫' },
  { pagePath: '/pages/profile/index', text: '我的', glyph: '◯' },
];

export default function CustomTabBar() {
  const [selected, setSelected] = useState(tabStore.getIndex());

  useEffect(() => {
    return tabStore.subscribe(setSelected);
  }, []);

  const handleSwitch = (idx: number, url: string) => {
    tabStore.setIndex(idx);
    Taro.switchTab({ url });
  };

  return (
    <View className='ed-tabbar'>
      {TAB_ITEMS.map((item, idx) => {
        const isActive = selected === idx;
        return (
          <View
            key={item.pagePath}
            className={`ed-tabbar__item ${isActive ? 'ed-tabbar__item--active' : ''}`}
            onClick={() => handleSwitch(idx, item.pagePath)}
          >
            {item.prominent ? (
              <View className='ed-tabbar__plus-pill'>
                <Text className='ed-tabbar__plus-text'>+</Text>
              </View>
            ) : (
              <Text className='ed-tabbar__glyph'>{item.glyph}</Text>
            )}
            <Text className={`ed-tabbar__label ${isActive ? 'ed-tabbar__label--active' : ''}`}>
              {item.text}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
