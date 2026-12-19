import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AcaraviaLogo } from './AcaraviaLogo';

export function LoadingScreen() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (window.location.search.includes('autostart=1')) return false;
    return true;
  });

  useEffect(() => {
    if (!visible) return;
    const duration = prefersReduced ? 120 : 650;
    const timer = window.setTimeout(() => setVisible(false), duration);
    return () => window.clearTimeout(timer);
  }, [visible, prefersReduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="acaravia-loader"
          aria-hidden="true"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.1 : 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] bg-[#050507] flex flex-col items-center justify-center gap-6"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <AcaraviaLogo variant="vertical" theme="dark" showSubtitle />
          </motion.div>
          <div className="w-40 h-[2px] bg-white/10 overflow-hidden rounded-full">
            <motion.div
              className="h-full bg-neon-gradient-animated"
              initial={{ x: '-100%' }}
              animate={{ x: '0%' }}
              transition={{ duration: prefersReduced ? 0.1 : 0.58, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
