import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const VARIANTS = {
  primary:
    'bg-[#A8E63A] dark:bg-[#B5F36A] text-[#171B19] hover:bg-[#b8f052] border border-transparent shadow-sm',
  dark: 'bg-gradient-to-br from-[#234E4B] to-[#153735] text-white hover:from-[#1c413e] hover:to-[#0f2928] border border-transparent shadow-sm',
  outline:
    'bg-white dark:bg-[#1B2520] text-[#171B19] dark:text-[#F2F4EF] border border-[#E2E3DC] dark:border-[#2D3932] hover:border-[#234E4B] dark:hover:border-[#4D9185] hover:bg-[#F5F2EC] dark:hover:bg-[#222F29]',
  ghost: 'bg-transparent text-current border border-white/25 hover:bg-white/10',
  danger:
    'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/50 hover:bg-red-100 dark:hover:bg-red-900/40',
};

const SIZES = {
  sm: 'px-3.5 py-2 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3.5 text-sm sm:text-base',
};

export default function Button({
  children,
  to,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  ...rest
}) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`;

  if (to) {
    return (
      <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.985 }} className="inline-flex">
        <Link to={to} className={classes} {...rest}>
          {children}
        </Link>
      </motion.div>
    );
  }

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.985 }}
      className={classes}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
