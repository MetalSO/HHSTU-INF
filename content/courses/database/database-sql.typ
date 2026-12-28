#import "/typst/course.typ": *
#show: course.with((
  id: "database-sql",
  title: "数据库编程｜从订单统计到 SQL 查询",
  courseId: "database",
  date: "2026-12-23",
  summary: "用商品订购和酒店入住题练习连接、聚合、空值、视图和授权。",
  tags: ("期末复习", "专项练习", "SQL",),
  cover: (type: 2, label: "数据库"),
  attachments: ("database-exercises",),
))

对应《复习题》第五部分编程题。拿到查询题先问自己，结果中的一行代表一笔订单、一件商品，还是一位顾客？

= 谁买过智能手机 <join>

第 1 组第 2 问要求用关系代数表达。先把 Customer 与 Orders 按 Cno 连接，再按 Gno 连接 Goods，选择商品名为“智能手机”的行，最后投影顾客姓名。用 SQL 可以这样核对结果。

```sql
SELECT DISTINCT c.Cname
FROM Customer c
JOIN Orders o ON o.Cno = c.Cno
JOIN Goods g ON g.Gno = o.Gno
WHERE g.Gname = '智能手机';
```

DISTINCT 让结果与关系代数的集合语义一致。若目标是区分同名顾客，还应输出顾客号。

= 总数量最多的商品 <maximum>

第 1 组第 4 问要比较每种商品的订购总量。假设甲有两笔各 6 件，乙只有一笔 10 件。比较单笔会选乙，按商品汇总才会选甲。

#animation("maximum")

原卷示例按总量降序排列，会把后面的商品也列出来。下面先汇总，再筛出所有并列第一的商品。

```sql
WITH totals AS (
  SELECT Gno, SUM(Num) AS qty
  FROM Orders
  GROUP BY Gno
)
SELECT g.*
FROM Goods g
JOIN totals t ON t.Gno = g.Gno
WHERE t.qty = (SELECT MAX(qty) FROM totals);
```

= 行筛选、分组筛选和空值 <conditions>

第 1 组第 5 问要求视图保留单笔数量至少 10 的订单，用 WHERE。若改成累计订购至少 10 件的商品，按 Gno 分组后用 HAVING。

```sql
CREATE VIEW Hot_Order AS
SELECT * FROM Orders WHERE Num >= 10;

SELECT Gno FROM Orders
GROUP BY Gno HAVING SUM(Num) >= 10;
```

第 2 组查尚未退房的记录，用 `Codate IS NULL`。空值表示日期未知或尚未填写，等号比较得不到真值。

= 授权能否转交 <grants>

第 1 组第 7 问明确允许 user4 转授查询权，第 2 组只允许 user5 查询入住记录。对照两句的结尾。

```sql
GRANT SELECT ON Customer TO user4 WITH GRANT OPTION;
GRANT SELECT ON CheckIn TO user5;
```
