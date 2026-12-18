import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const VARIANTS = {
  primary: 'bg-[#A3E635] text-[#0B0D0C] hover:bg-[#bef264] border border-transparent shadow-sm',
  dark: 'bg-[#111413] text-white hover:bg-[#222825] border border-transparent shadow-sm',
  outline: 'bg-white text-[#111413] border border-[#D4D7D1] hover:border-[#111413] hover:bg-[#F7F7F4]',
  ghost: 'bg-transparent text-current border border-white/20 hover:bg-white/10',
  danger: 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100',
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
  const classes = `inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`;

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
