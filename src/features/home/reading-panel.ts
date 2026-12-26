import { defaults, type Action, type createPose } from './reading-pose'

export function mountPanel(
  pose: ReturnType<typeof createPose>,
  signal: AbortSignal,
  pause: (value: boolean) => void,
  paint: () => void,
) {
  const host = document.body.appendChild(document.createElement('aside'))
  signal.addEventListener('abort', () => host.remove(), { once: true })
  host.ariaLabel = '阅读动画调试'
  const root = host.attachShadow({ mode: 'open' })
  root.innerHTML = `<style>
    :host { position:fixed; inset:auto auto 12px 12px; z-index:100; color-scheme:light; font:14px/1.6 system-ui; color:#163d32 }
    details { background:#fafff7f5; border:1px solid #9fbeb2; border-radius:12px; padding:10px; box-shadow:0 6px 28px #1232; max-height:80vh; overflow:auto }
    summary { cursor:pointer; font-weight:600 }
    label { display:grid; grid-template-columns:5em 1fr 3em; gap:6px; margin:6px 0 }
    input { accent-color:#145c48 }
    button { cursor:pointer; padding:6px 9px; background:#e3f3e9; border:0; border-radius:6px; color:inherit; margin:3px }
  </style><details open><summary>阅读动画调试</summary><form></form></details>`
  const panel = root.querySelector('form')!
  const reset: (() => void)[] = []
  function slider(key: keyof typeof defaults, name: string, min: number, max: number, step: number) {
    const label = panel.appendChild(document.createElement('label'))
    label.append(name)
    const input = label.appendChild(document.createElement('input'))
    const value = label.appendChild(document.createElement('output'))
    Object.assign(input, { type: 'range', min, max, step })
    input.oninput = () => {
      pose.settings[key] = input.valueAsNumber
      value.value = input.value
      paint()
    }
    const restore = () => (input.value = value.value = String(defaults[key]))
    reset.push(restore)
    restore()
  }
  slider('wind', '风力', 0, 1.6, 0.1)
  slider('elasticity', '发丝弹性', 12, 40, 1)
  slider('damping', '发丝阻尼', 4, 12, 0.5)
  slider('breath', '呼吸幅度', 0, 1.6, 0.1)
  slider('interval', '眨眼秒数', 1.5, 9, 0.1)
  function button(name: string, click: () => void) {
    const control = panel.appendChild(document.createElement('button'))
    control.type = 'button'
    control.textContent = name
    control.onclick = click
    return control
  }
  let paused = false
  const toggle = button('暂停', () => {
    paused = !paused
    toggle.textContent = paused ? '继续' : '暂停'
    pause(paused)
  })
  button('前进一帧', () => {
    if (!paused) toggle.click()
    pose.step(1 / 60)
    paint()
  })
  button('恢复默认值', () => {
    Object.assign(pose.settings, defaults)
    reset.forEach((restore) => restore())
    paint()
  })
  panel.append(document.createElement('br'))
  function preview(action: Action, name: string, frames: number) {
    button(name, () => {
      pose.trigger(action)
      if (paused) for (let i = 0; i < frames; i++) pose.step(1 / 60)
      paint()
    })
  }
  preview('gust', '微风', 94)
  preview('blink', '眨眼', 6)
  preview('pet', '摸猫', 39)
  preview('page', '翻页', 78)
}
