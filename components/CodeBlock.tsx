'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Check } from 'lucide-react';

interface CodeBlockProps {
  children: React.ReactNode;
  language?: string;
  className?: string;
  inline?: boolean;
}

export default function CodeBlock({ children, language, className, inline }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(String(children).replace(/\n$/, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (inline) {
    return (
      <code className="bg-black/30 text-orange-300 px-1.5 py-0.5 rounded text-sm font-mono">
        {children}
      </code>
    );
  }

  return (
    <div className="relative group/code my-4 rounded-lg border border-claude-border">
      {/* Header with language */}
      <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-2 bg-black/80 backdrop-blur-md border-b border-claude-border rounded-t-lg">
        <span className="text-xs text-claude-text-muted font-mono">
          {language || 'code'}
        </span>
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={handleCopy}
          className="p-1.5 rounded hover:bg-white/10 transition-colors relative"
          title="Copy code"
        >
          <AnimatePresence mode="wait">
            {copied ? (
              <motion.div
                key="check"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <Check className="w-4 h-4 text-green-400" />
              </motion.div>
            ) : (
              <motion.div
                key="copy"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <Copy className="w-4 h-4 text-claude-text-muted" />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>

        {/* Copied toast inside sticky header */}
        <AnimatePresence>
          {copied && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-full right-2 mt-2 px-2 py-1 bg-green-500 text-white text-xs rounded shadow-lg pointer-events-none"
            >
              Copied!
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {/* Code content */}
      <pre className="bg-black/30 p-4 overflow-x-auto rounded-b-lg">
        <code className={`text-sm font-mono text-green-300 leading-relaxed ${className || ''}`}>
          {children}
        </code>
      </pre>
      
    </div>
  );
}

// Smaller version for compare mode
export function CodeBlockCompact({ children, language, className, inline }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(String(children).replace(/\n$/, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (inline) {
    return (
      <code className="bg-black/40 text-orange-300 px-1.5 py-0.5 rounded text-xs font-mono">
        {children}
      </code>
    );
  }

  return (
    <div className="relative group/code my-3 rounded-lg border border-claude-border">
      {/* Header with language */}
      <div className="sticky top-0 z-10 flex items-center justify-between px-3 py-1.5 bg-black/80 backdrop-blur-md border-b border-claude-border rounded-t-lg">
        <span className="text-xs text-claude-text-muted font-mono">
          {language || 'code'}
        </span>
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={handleCopy}
          className="p-1 rounded hover:bg-white/10 transition-colors relative"
          title="Copy code"
        >
          <AnimatePresence mode="wait">
            {copied ? (
              <motion.div
                key="check"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <Check className="w-3.5 h-3.5 text-green-400" />
              </motion.div>
            ) : (
              <motion.div
                key="copy"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <Copy className="w-3.5 h-3.5 text-claude-text-muted" />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>

        {/* Copied toast inside sticky header */}
        <AnimatePresence>
          {copied && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-full right-0 mt-2 px-2 py-1 bg-green-500 text-white text-xs rounded shadow-lg pointer-events-none"
            >
              Copied!
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {/* Code content */}
      <pre className="bg-black/40 p-3 overflow-x-auto rounded-b-lg">
        <code className={`text-xs font-mono text-green-300 leading-relaxed ${className || ''}`}>
          {children}
        </code>
      </pre>
      
    </div>
  );
}
