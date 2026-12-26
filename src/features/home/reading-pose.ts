export const defaults = { wind: 1, elasticity: 24, damping: 6, breath: 1, interval: 4.6 }
export type Action = 'gust' | 'blink' | 'pet' | 'page'

export function clamp(x: number) {
  return Math.max(0, Math.min(1, x))
}

function pulse(age: number, duration: number) {
  return age <= 0 || age >= duration ? 0 : Math.sin((Math.PI * age) / duration) ** 2
}

function blink(age: number) {
  if (age < 0 || age >= 0.27) return 0
  return age < 0.09
    ? Math.sin(((age / 0.09) * Math.PI) / 2)
    : Math.cos((((age - 0.09) / 0.18) * Math.PI) / 2)
}

export function createPose() {
  const settings = { ...defaults }
  let time = 0
  let pet = -10
  let rub = -10
  let knead = -10
  let nextKnead = 8
  let gust = -10
  let nextGust = 6
  let page = -16
  let lastBlink = -2
  let double = false
  let next = 0.75
  const locks = [0.17, 0.36, 0.58, 0.78].map((delay) => ({ delay, position: 0, velocity: 0 }))

  function wind(delay: number) {
    const t = time - delay
    const breeze = (0.72 + 0.28 * Math.sin(0.65 * t)) * Math.sin(1.52 * t) + 0.18 * Math.sin(3.4 * t)
    const burst = pulse(t - gust, 2.7)
    return settings.wind * (breeze * (1 - burst) + burst * 1.35)
  }

  function trigger(action: Action) {
    if (action === 'gust') {
      gust = time
      nextGust = time + 10 + Math.random() * 10
    }
    if (action === 'page') page = time
    // 轻摸抬头，再摸一下就蹭一蹭。动作未结束时不重复排队。
    if (action === 'pet' && time - rub >= 2.1) {
      if (time - pet < 2.4) rub = time
      else pet = time
    }
    if (action === 'blink') {
      lastBlink = time
      double = Math.random() < 0.17
      next = 0.72 + Math.random() * 0.56
    }
  }

  function step(dt: number) {
    time += dt
    if (time >= nextGust) trigger('gust')
    if (time >= nextKnead) {
      knead = time
      nextKnead = time + 13 + Math.random() * 11
    }
    if (time - lastBlink > next * settings.interval) trigger('blink')
    if (time - page >= 21) trigger('page')
    for (const lock of locks) {
      const force = (wind(lock.delay) - lock.position) * settings.elasticity
      lock.velocity += (force - settings.damping * lock.velocity) * dt
      lock.position += lock.velocity * dt
    }
  }

  function sample() {
    const age = time - pet
    // 吸气稍短，呼气稍长，肩、衣领和猫爪共用同一支撑点。
    const phase = 1.37 * time + 0.19 * Math.sin(0.57 * time)
    const breath = settings.breath * Math.sin(phase + 0.15 * Math.sin(phase))
    const cat = Math.sin(1.86 * time + 0.18 * Math.sin(time))
    const nuzzle = pulse(time - rub, 2.1)
    return {
      time,
      // 从右上树枝到左下草尖，同一阵风依次抵达。
      branch: wind(0),
      twig: wind(0.27),
      tips: wind(0.54),
      grass: wind(0.96),
      ripple: settings.wind * Math.sin(4.15 * time + 0.7 * Math.sin(time)),
      locks: locks.map((lock) => Math.max(-2, Math.min(2, lock.position))),
      shoulder: -3 * breath,
      back: -2.8 * cat,
      head: -1.05 * cat + 1.6 * pulse((time + 9) % 12.7, 2.1),
      lift: pulse(age, 1.45),
      peek: pulse(age - 0.14, 1.1) * (1 - nuzzle),
      nuzzle,
      paw: pulse(time - knead, 1.25) + 0.7 * pulse(time - rub - 0.22, 1.4),
      farPaw: pulse(time - knead - 0.52, 1.32) + 0.6 * nuzzle,
      twitch: pulse(age, 0.36) + pulse(age - 0.4, 0.23) * 0.48 + 0.54 * pulse((time + 4) % 11.4, 0.42),
      closed: blink(time - lastBlink) + (double ? blink(time - lastBlink - 0.36) : 0),
      page: clamp((time - page) / 2.6),
    }
  }
  return { settings, trigger, step, sample }
}

export type ReadingPose = ReturnType<ReturnType<typeof createPose>['sample']>
