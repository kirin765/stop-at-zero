type Dict = {
  title: string
  best: (n: number) => string
  tapToStart: string
  target: (n: number) => string
  tapToStop: string
  perfect: string
  combo: (n: number) => string
  off: (n: number) => string
  round: (n: number) => string
  score: (n: number) => string
  gameOver: string
  restart: string
  continueAd: string
  newRecord: string
}

const ko: Dict = {
  title: '숫자 멈추기',
  best: (n) => `최고 ${n}`,
  tapToStart: '탭하여 시작',
  target: (n) => `목표 ${n}`,
  tapToStop: '목표에서 탭!',
  perfect: '퍼펙트!',
  combo: (n) => `${n} 콤보`,
  off: (n) => `오차 ${n}`,
  round: (n) => `라운드 ${n}`,
  score: (n) => `점수 ${n}`,
  gameOver: '게임 오버',
  restart: '탭하여 재시작',
  continueAd: '광고 보고 1회 부활',
  newRecord: '신기록!',
}

const en: Dict = {
  title: 'Stop at Zero',
  best: (n) => `Best ${n}`,
  tapToStart: 'Tap to start',
  target: (n) => `Target ${n}`,
  tapToStop: 'Tap on target!',
  perfect: 'PERFECT!',
  combo: (n) => `${n} COMBO`,
  off: (n) => `Off by ${n}`,
  round: (n) => `Round ${n}`,
  score: (n) => `Score ${n}`,
  gameOver: 'Game Over',
  restart: 'Tap to restart',
  continueAd: 'Watch ad to continue',
  newRecord: 'NEW!',
}

const ja: Dict = {
  title: 'ストップ・アット・ゼロ',
  best: (n) => `ベスト ${n}`,
  tapToStart: 'タップでスタート',
  target: (n) => `目標 ${n}`,
  tapToStop: '目標でタップ！',
  perfect: 'パーフェクト！',
  combo: (n) => `${n} コンボ`,
  off: (n) => `誤差 ${n}`,
  round: (n) => `ラウンド ${n}`,
  score: (n) => `スコア ${n}`,
  gameOver: 'ゲームオーバー',
  restart: 'タップでリスタート',
  continueAd: '広告を見てコンティニュー',
  newRecord: '新記録！',
}

const lang = navigator.language.toLowerCase()
export const t: Dict = lang.startsWith('ko') ? ko : lang.startsWith('ja') ? ja : en
