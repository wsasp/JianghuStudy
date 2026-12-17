import { createContext, useContext } from 'react'
import { Egg, FlaskRound, ScrollText } from 'lucide-react'

const sharedNavigation = { home: '首页', manage: '数据管理' }
export const appName = '成长手账'

export const themes = {
  wuxia: {
    id: 'wuxia',
    label: '武侠风',
    journalSuffix: '的江湖日志',
    navigation: { ...sharedNavigation, study: '习文', training: '习武', rewards: '兵器库' },
    currency: '宝葫芦',
    collectibles: '江湖藏品',
    collectibleSettings: '藏品设置',
    todo: '待修行',
    brandIcon: ScrollText,
    currencyIcon: FlaskRound,
    browserColor: '#101b17',
  },
  egg: {
    id: 'egg',
    label: '彩蛋乐园',
    journalSuffix: '的彩蛋手账',
    navigation: { ...sharedNavigation, study: '学习', training: '运动', rewards: '奖励屋' },
    currency: '彩蛋币',
    collectibles: '派对收藏',
    collectibleSettings: '收藏设置',
    todo: '待完成',
    brandIcon: Egg,
    currencyIcon: Egg,
    browserColor: '#f9f5ff',
    standardSubjects: true,
    subjectColors: {
      chinese: '#7856b4', math: '#3873ad', english: '#23786a',
      physics: '#bb4d69', chemistry: '#a86719', history: '#9b58a5',
    },
  },
}

export const getTheme = (id) => Object.hasOwn(themes, id) ? themes[id] : themes.wuxia
export const ThemeContext = createContext(themes.wuxia)
export const useTheme = () => useContext(ThemeContext)
