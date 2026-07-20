import { useEffect, useRef } from 'react';

/**
 * 为滚动容器添加鼠标/触摸拖动滚动能力。
 * 传入容器的 ref，自动绑定 pointer 事件：按下拖拽 → 改变 scrollTop/scrollLeft。
 * 5px 阈值区分拖拽与点击；拖拽开始时禁用文本选中。
 */
export function useDragScroll<T extends HTMLElement>(ref: React.RefObject<T | null>) {
  const drag = useRef({ active: false, moved: false, startX: 0, startY: 0, startScrollX: 0, startScrollY: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // 标记容器支持触摸拖拽（覆盖浏览器默认触控滚动）
    el.style.touchAction = 'none';

    const onPointerDown = (e: PointerEvent) => {
      // 不拦截按钮/输入框/链接上的点击，保证控件交互不受影响
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('button, input, select, textarea, a, label')) return;

      drag.current = {
        active: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        startScrollX: el.scrollLeft,
        startScrollY: el.scrollTop,
      };
      el.classList.add('dragging');
      document.body.style.userSelect = 'none';
      document.body.style.webkitUserSelect = 'none';
      window.addEventListener('pointermove', onWindowMove);
      window.addEventListener('pointerup', onWindowUp);
    };

    const onWindowMove = (e: PointerEvent) => {
      if (!drag.current.active) return;
      const dx = e.clientX - drag.current.startX;
      const dy = e.clientY - drag.current.startY;
      if (Math.abs(dx) + Math.abs(dy) > 5) drag.current.moved = true;
      el.scrollTop = drag.current.startScrollY - dy;
      el.scrollLeft = drag.current.startScrollX - dx;
    };

    const onWindowUp = () => {
      drag.current.active = false;
      el.classList.remove('dragging');
      document.body.style.userSelect = '';
      document.body.style.webkitUserSelect = '';
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
    };

    el.addEventListener('pointerdown', onPointerDown);

    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      document.body.style.userSelect = '';
      document.body.style.webkitUserSelect = '';
      el.classList.remove('dragging');
    };
  }, [ref]);

  /** 检查最近一次 pointerdown→pointerup 是否构成拖拽（移动 >5px）。用于调用方在 click 逻辑中过滤拖拽误触。 */
  return { moved: () => drag.current.moved };
}
