import { Capacitor } from '@capacitor/core'
import {
  AdMob,
  BannerAdSize,
  BannerAdPosition,
  RewardAdPluginEvents,
} from '@capacitor-community/admob'

// Google official test ad unit IDs — TESTING=true keeps us on test inventory.
const BANNER_ID = 'ca-app-pub-3940256099942544/6300978111'
const INTERSTITIAL_ID = 'ca-app-pub-3940256099942544/1033173712'
const REWARDED_ID = 'ca-app-pub-3940256099942544/5224354917'
const TESTING = true

const native = Capacitor.isNativePlatform()
const INTERSTITIAL_EVERY = 2

let interstitialReady = false
let gameOverCount = 0

export async function initAds() {
  if (!native) return
  await AdMob.initialize({})
  await showBanner()
  void prepareInterstitial()
}

async function showBanner() {
  try {
    await AdMob.showBanner({
      adId: BANNER_ID,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: TESTING,
    })
  } catch {
    /* offline / no fill — game continues without banner */
  }
}

async function prepareInterstitial() {
  try {
    await AdMob.prepareInterstitial({ adId: INTERSTITIAL_ID, isTesting: TESTING })
    interstitialReady = true
  } catch {
    interstitialReady = false
  }
}

export async function onGameOver() {
  if (!native) return
  gameOverCount++
  if (gameOverCount % INTERSTITIAL_EVERY !== 0) return
  if (!interstitialReady) await prepareInterstitial()
  if (!interstitialReady) return
  try {
    await AdMob.showInterstitial()
  } catch {
    /* show failed — skip */
  }
  interstitialReady = false
  void prepareInterstitial()
}

// Rewarded "revive" — resolves true only if the reward is granted.
export async function showRewarded(): Promise<boolean> {
  if (!native) return false
  let rewarded = false
  const handle = await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
    rewarded = true
  })
  try {
    await AdMob.prepareRewardVideoAd({ adId: REWARDED_ID, isTesting: TESTING })
    await AdMob.showRewardVideoAd()
  } catch {
    rewarded = false
  } finally {
    await handle.remove()
  }
  return rewarded
}
