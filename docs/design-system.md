# 设计系统

## 样式归属

- styles/tokens.css 定义语义色、暗色主题、间距、字号、触控尺寸、圆角、阴影与时间曲线。优先引用已有变量，例如 var(--accent)、var(--paper)、var(--radius-md)。
- styles/global.css 保留文档和通用布局，styles/navigation.css 统一站点导航的尺寸与断点。阅读器、资源卡片、搜索弹窗和交互图的特定样式归属 features 下对应模块。页面特有样式使用 Astro 作用域。
- 板块的色调由 courses.json 提供，分别用于入口和页头。标题与操作文字仍使用主题前景色。

## 控件

使用 Button.astro 统一普通操作、下载链接和图标按钮。表单提交显式传 type="submit"。日历、粒子画布等有专用布局的原生按钮可加 data-motion="control" 复用按压和释放动效。稳定操作区可以用 --btn-hover、--btn-press 和 --btn-shadow 覆盖反馈。保留可见焦点和禁用语义。

## 动效

- 滚动入场在元素上添加 data-reveal。仅在支持滚动时间线且用户允许动态效果时启用。内容在静态状态下可见。
- 首页首屏使用 features/home/Landscape.astro，竖屏插画在标题和快捷入口之后占据剩余高度。原画、画布和摸猫按钮以同一容器为坐标系，修改布局后在窄屏、横屏和减少动态效果下分别检查。
- 标题描线复用 Rise.astro，首屏错峰复用 Entrance.astro。入场使用独立的 translate 或 opacity，避免覆盖按钮的 transform。
- 验证快速重复、按住后移出、键盘焦点、触摸尺寸、暗色模式和减少动态效果。动画不应延迟真实输入。
