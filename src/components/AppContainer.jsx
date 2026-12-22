import React from 'react';
import { motion } from 'framer-motion';

// Generic page layout container that inherits the Dashboard's UI system
const AppContainer = ({ title, children, action }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="page"
    >
      <div className="section-header" style={{ marginBottom: '24px' }}>
        <h1 className="header-title" style={{ fontSize: '24px' }}>{title}</h1>
        {action && action}
      </div>
      {children}
    </motion.div>
  );
};

export default AppContainer;
