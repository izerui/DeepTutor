/**
 * 骨架屏原语（motion.md「加载与重试」：首屏按真实布局占位，只替换等待区，
 * 结果直接显示）。静态占位、无动画——与原型 interaction.css 的占位一致；
 * 颜色和形状由 globals.css 的 .dt-skel 承担，组件只管尺寸和组合。
 */
export function SkeletonLine({
  width,
  height = 10,
  className,
}: {
  width: number | string;
  height?: number;
  className?: string;
}) {
  return (
    <div
      className={`dt-skel ${className ?? ""}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

/** 卡片形状骨架：标题线 + N 行文字线（行宽递减收尾）。 */
export function SkeletonCard({ lines = 2 }: { lines?: number }) {
  return (
    <div className="dt-skel-card rounded-lg border border-[var(--border)] bg-[var(--card)] p-4">
      <SkeletonLine width="45%" height={14} />
      {Array.from({ length: lines }, (_, index) => (
        <SkeletonLine
          key={index}
          width={index === lines - 1 ? "62%" : "88%"}
          className="mt-2.5"
        />
      ))}
    </div>
  );
}

/** 卡片网格骨架：市场、书架这类卡片列表的等待区。 */
export function SkeletonCardGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="dt-page-grid dt-page-grid-3">
      {Array.from({ length: count }, (_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  );
}

/** 任意矩形占位：图表、封面、地图等非文字区域。 */
export function SkeletonBox({
  width,
  height,
  className,
}: {
  width: number | string;
  height: number | string;
  className?: string;
}) {
  return (
    <div
      className={`dt-skel ${className ?? ""}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
