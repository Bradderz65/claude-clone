'use client';

import React from 'react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { Copy, Check, User, Sparkles } from 'lucide-react';
import { Message } from '@/types';
import CodeBlock from './CodeBlock';

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
}

export default function ChatMessage({ message, isStreaming }: ChatMessageProps) {
  const [copied, setCopied] = React.useState(false);

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isUser = message.role === 'user';

  const markdownComponents = React.useMemo(() => ({
    code: ({ node, className, children, ...props }: any) => {
      const match = /language-(\w+)/.exec(className || '');
      const isInline = !match && !String(children).includes('\n');
      
      return (
        <CodeBlock
          language={match ? match[1] : undefined}
          inline={isInline}
          className={className}
        >
          {children}
        </CodeBlock>
      );
    },
    p: ({ children }: any) => <p className="mb-3 last:mb-0">{children}</p>,
    ul: ({ children }: any) => <ul className="list-disc list-inside mb-3 space-y-1">{children}</ul>,
    ol: ({ children }: any) => <ol className="list-decimal list-inside mb-3 space-y-1">{children}</ol>,
    li: ({ children }: any) => <li className="text-claude-text">{children}</li>,
    h1: ({ children }: any) => <h1 className="text-xl font-bold mb-3 mt-4">{children}</h1>,
    h2: ({ children }: any) => <h2 className="text-lg font-bold mb-2 mt-3">{children}</h2>,
    h3: ({ children }: any) => <h3 className="text-base font-bold mb-2 mt-3">{children}</h3>,
    pre: ({ children }: any) => <>{children}</>,
    blockquote: ({ children }: any) => (
      <blockquote className="border-l-3 border-claude-accent pl-4 my-3 text-claude-text-muted italic">
        {children}
      </blockquote>
    ),
    a: ({ href, children }: any) => (
      <a href={href} className="text-claude-accent hover:underline" target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ),
  }), []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`group flex gap-4 py-4 px-6 ${isUser ? '' : 'bg-claude-sidebar/30'}`}
    >
      {/* Avatar */}
      <div className="flex-shrink-0">
        {isUser ? (
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
            <User className="w-4 h-4 text-white" />
          </div>
        ) : (
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-medium text-claude-text text-sm">
            {isUser ? 'You' : 'Claude'}
          </span>
          {!isUser && !isStreaming && (
            <button
              onClick={copyToClipboard}
              className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-claude-hover transition-all"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-green-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-claude-text-muted" />
              )}
            </button>
          )}
        </div>

        <div className="message-content text-claude-text text-sm leading-relaxed">
          {isStreaming && !message.content ? (
            <div className="flex items-center gap-1">
              <div className="typing-dot w-2 h-2 bg-claude-accent rounded-full" />
              <div className="typing-dot w-2 h-2 bg-claude-accent rounded-full" />
              <div className="typing-dot w-2 h-2 bg-claude-accent rounded-full" />
            </div>
          ) : (
            <ReactMarkdown
              components={markdownComponents}
            >
              {message.content}
            </ReactMarkdown>
          )}
        </div>
      </div>
    </motion.div>
  );
}
