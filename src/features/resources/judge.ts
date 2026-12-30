// 资源搜索会动态装入课程列表。自定义元素同时接管首屏和后续插入的查询器。
customElements.define('hhstu-judge', class extends HTMLElement {
  connectedCallback() {
    const picker = this.querySelector('select')!
    const [prev, next] = this.querySelectorAll('button')
    const result = this.querySelector('[role=status]')!
    const show = () => {
      const { key, verdict } = picker.selectedOptions[0].dataset
      result.textContent = '答案卷第 ' + key + ' 条，' + verdict
      prev.disabled = picker.selectedIndex === 0
      next.disabled = picker.selectedIndex === picker.length - 1
    }
    picker.onchange = show
    for (const btn of [prev, next]) btn.onclick = () => {
      picker.selectedIndex += Number(btn.dataset.step)
      show()
    }
    show()
  }
})
