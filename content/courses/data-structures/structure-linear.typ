#import "/typst/course.typ": *
#show: course.with((
  id: "structure-linear",
  title: "数据结构｜循环队列与链表指针",
  courseId: "data-structures",
  date: "2026-12-23",
  summary: "通过队列回绕、连续删除和原地逆置练习手算与程序填空。",
  tags: ("期末复习", "专项练习", "链表",),
  cover: (type: 0, label: "数据结构"),
  attachments: ("structure-bank",),
))

配套 DOCX 含五类题，共 280 道。原件为纯题目版，以下用应用题和程序填空中的例子演示如何逐步检查答案。

= 循环队列过了数组末尾 <queue>

应用第 1 题用长度为 5 的数组。约定 front 指向队头，rear 指向下一次写入的位置，每移动一次都对 5 取模。

#animation("queue")

#table(columns: 4,
  [操作], [front], [rear], [从队头到队尾],
  [入 a、b、c、d], [0], [4], [a b c d],
  [出两次], [2], [4], [c d],
  [入 e], [2], [0], [c d e],
)

此时元素个数为 (0 − 2 + 5) mod 5 = #strong[3]。rear 回到 0 只说明写入位置回绕了。

应用第 3 题少用一个单元，数组长 6，front 为 1，rear 为 0。再前进一步就会撞上队头，因此队列已满。一般地，预留一个单元时，队空条件是两指针相等，队满条件是 `(rear + 1) % m == front`。

= 删除连续相同的结点 <delete>

第五部分第 11 题要求删除所有值为 x 的结点。让 p 始终指向待检查结点的前驱，从头结点开始。四处空依次对应循环条件、保存待删结点、绕过它、释放它。

#animation("delete")

```c
while (p->next != NULL) {
    if (p->next->data == x) {
        q = p->next;
        p->next = q->next;
        free(q);
    } else {
        p = p->next;
    }
}
```

用“头 → x → x → 3”检验。删掉第一个 x 后，p 仍指向头结点，下一轮才能检查第二个 x。如果删除后也移动 p，就会漏删。

= 原地逆置先保存后继 <reverse>

第五部分第 12 题先让 p 指向原首元，再置 `L->next = NULL`。只要 p 非空，就把它移到新表最前面。

#animation("reverse")

```c
while (p != NULL) {
    q = p->next;
    p->next = L->next;
    L->next = p;
    p = q;
}
```

以 1、2、3 为例，新表依次为 1，2 → 1，3 → 2 → 1。第一步保存 q 是为了在改写指针后仍能访问未处理的部分。每个结点移动一次，时间 O(n)，额外空间 O(1)。
