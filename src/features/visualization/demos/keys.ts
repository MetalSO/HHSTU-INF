import type { Lesson } from '../types'
export default {
  title: '职工号的属性闭包',
  scene: 'keys',
  notes: [
    '从职工号开始，逐步找出能确定的属性。',
    '每人只参加一个项目，因此能确定姓名和项目号。',
    '沿项目号再查到项目名和负责人。已经找到的属性要保留。',
    '已知职工号和项目号，还能确定工时。所有属性都已覆盖，职工号就是候选码。',
  ],
} satisfies Lesson
