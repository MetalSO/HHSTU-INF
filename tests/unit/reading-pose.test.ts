import { expect, test } from 'vitest'
import { createPose } from '../../src/features/home/reading-pose'

test('连续摸猫只蹭一次，松手后自然回到睡姿', () => {
  const pose = createPose()
  pose.trigger('pet')
  pose.step(0.7)
  expect(pose.sample().peek).toBeGreaterThan(0.9)
  pose.trigger('pet')
  for (let i = 0; i < 21; i++) {
    pose.step(0.05)
    pose.trigger('pet')
  }
  expect(pose.sample().nuzzle).toBeCloseTo(1)
  pose.step(1.2)
  expect(pose.sample()).toMatchObject({ lift: 0, peek: 0, nuzzle: 0, paw: 0, farPaw: 0 })
})
