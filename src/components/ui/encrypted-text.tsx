"use client";
import React, { useEffect, useRef, useState } from "react";
import { motion, useInView } from "motion/react";
import { cn } from "@/lib/utils";

type EncryptedTextProps = {
  text: string;
  className?: string;
  /**
   * Time in milliseconds between revealing each subsequent real character.
   * Lower is faster. Defaults to 50ms per character.
   */
  revealDelayMs?: number;
  /** Optional custom character set to use for the gibberish effect. */
  charset?: string;
  /**
   * Time in milliseconds between gibberish flips for unrevealed characters.
   * Lower is more jittery. Defaults to 50ms.
   */
  flipDelayMs?: number;
  /** CSS class for styling the encrypted/scrambled characters */
  encryptedClassName?: string;
  /** CSS class for styling the revealed characters */
  revealedClassName?: string;
};

const DEFAULT_CHARSET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-={}[];:,.<>/?";

function generateRandomCharacter(charset: string): string {
  const index = Math.floor(Math.random() * charset.length);
  return charset.charAt(index);
}

function scramble(text: string, revealCount: number, charset: string): string {
  return text
    .split("")
    .map((ch, i) =>
      i < revealCount || ch === " " ? ch : generateRandomCharacter(charset),
    )
    .join("");
}

export const EncryptedText: React.FC<EncryptedTextProps> = ({
  text,
  className,
  revealDelayMs = 50,
  charset = DEFAULT_CHARSET,
  flipDelayMs = 50,
  encryptedClassName,
  revealedClassName,
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });

  // null = real text: what the server renders, and the final state
  const [frame, setFrame] = useState<{
    revealCount: number;
    display: string;
  } | null>(null);

  useEffect(() => {
    if (!isInView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const startTime = performance.now();
    let lastFlipTime = -Infinity;
    let frameId = 0;

    const update = (now: number) => {
      const revealCount = Math.max(
        0,
        Math.floor((now - startTime) / Math.max(1, revealDelayMs)),
      );

      if (revealCount >= text.length) {
        setFrame(null);
        return;
      }

      if (now - lastFlipTime >= flipDelayMs) {
        setFrame({ revealCount, display: scramble(text, revealCount, charset) });
        lastFlipTime = now;
      }

      frameId = requestAnimationFrame(update);
    };

    frameId = requestAnimationFrame(update);

    return () => cancelAnimationFrame(frameId);
  }, [isInView, text, revealDelayMs, charset, flipDelayMs]);

  if (!text) return null;

  const revealCount = frame?.revealCount ?? text.length;
  const display = frame?.display ?? text;

  return (
    <motion.span
      ref={ref}
      className={cn(className)}
      aria-label={text}
      role="text"
    >
      <span className={revealedClassName}>{display.slice(0, revealCount)}</span>
      <span className={encryptedClassName}>{display.slice(revealCount)}</span>
    </motion.span>
  );
};
